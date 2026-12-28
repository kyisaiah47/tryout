"""Cuts the Codex Sound recordings into one file and writes bank.js.   python3 tools/bank.py build RECORDINGS   or   bank.py DIR... to list takes
Only cuts, places and measures. Nothing is made here. Each take keeps the balance of the sound it replaces (OLD, measured the same way), LIFT dB louder."""
import subprocess, sys, glob, os, json, array, math
RATE = 48000
def read(path, extra=''):
    raw = subprocess.run(['ffmpeg','-v','error','-i',path,'-ac','1','-ar',str(RATE),*(['-af',extra] if extra else []),'-f','f32le','-'],capture_output=True,check=True).stdout
    a = array.array('f'); a.frombytes(raw); return a
K = 'highpass=f=60,highshelf=f=1500:g=4'          # close to how loudness meters weigh sound
def loud(a):                                      # the loudest 100 ms, in dB
    w = RATE//10; b = [x*x for x in a]+[0]*w; s = sum(b[:w]); m = s
    for i in range(len(b)-w):
        s += b[i+w]-b[i]; m = max(m, s)
    return 10*math.log10(m/w+1e-12)
def takes(a, floor=26, gap=.3):                   # stretches within `floor` dB of the loudest moment
    n = RATE//200; e = [max(abs(x) for x in a[i:i+n]) for i in range(0,len(a)-n,n)]
    lim = max(e)*10**(-floor/20); out = []
    for i,x in enumerate(e):
        if x < lim: continue
        if out and (i-out[-1][1])*n/RATE < gap: out[-1][1] = i
        else: out.append([i,i])
    return [(max(0,s*n-int(.006*RATE)), min(len(a),(t+1)*n+int(.09*RATE))) for s,t in out]
# Which takes the game uses: file, then where to cut it in seconds. The sound it replaces is in `measure/old`.
PICK = {
    'on': [('scene/on', .03, .50)],
    'step': [('more2/step1', .06, .19), ('more2/step2', .23, .43), ('play/step', .38, .56), ('play/step', 2.40, 2.58)],
    'throw': [('more3/throw2', .04, .30), ('more3/throw3', .04, .30), ('more2/throw1', .05, .32)],
    'hit': [('play/hit', .03, .62), ('play/hit', 2.73, 3.38)],
    'windup': [('play/windup', 1.40, 1.78), ('play/windup', 2.69, 3.14)],
    'hurt': [('more1/bump1', .03, .33), ('more1/bump2', .06, .29)],
    'warning': [('play/warning', .16, .555)],
    'volley': [('more3/volley1', .03, .56), ('play/volley', .49, .86)],
    'go': [('more1/go1', .01, .39), ('more1/go2', .01, .39)],
    'land': [('more2/land1', .02, .40), ('more2/land2', .05, .40), ('scene/land', 1.92, 2.17)],
    'flip': [('scene/flip', .30, .68), ('scene/flip', 1.25, 1.59)],
    'level': [('scene/level', 0, 1)],
    'bat': [('more2/bat1', .04, .30), ('scene/bat', .19, .38)],
    'mark': [('more1/mark2', 0, .36)],
    'miss': [('scene/miss', .09, .36), ('scene/miss', 1.61, 1.88), ('scene/miss', 3.11, 3.38)],
    'win': [('scene/win', 0, 1.55), ('scene/win', 2.68, 4.18)],
    'lose': [('scene/lose', 0, 1.60)],
}
QUIETER = {'step': 4}                             # comes several times a second, so it sits lower than the old one
LIFT = 8                                          # dB for the whole mix: the old sounds were too quiet for laptop and phone speakers

def build(src, out='sounds.flac'):
    tape, bank, rows = array.array('f'), {}, []
    for name, cuts in PICK.items():
        old = loud(read(f'measure/old/{name}.wav', K)); takes_ = []; g0 = None
        for f, s, t in cuts:
            a = read(f'{src}/{f}.wav')[int(s*RATE):int(t*RATE)]; n = len(a)
            up, down = int(.004*RATE), int(min(.06, (t-s)/3)*RATE)
            for i in range(up): a[i] *= .5-.5*math.cos(math.pi*i/up)
            for i in range(down): a[n-1-i] *= .5-.5*math.cos(math.pi*i/down)
            tmp = '/tmp/bank-take.wav'; write(tmp, a); l = loud(read(tmp, K))
            # The takes of one sound are made equally loud on the tape (never above -3 dB), so one gain fits all.
            takes_.append((f, a, l, max(map(abs, a))))
        want = min(l + 20*math.log10(.7/p) for _, _, l, p in takes_)
        gain = 10**((old - QUIETER.get(name, 0) + LIFT - want)/20); spots = []
        for f, a, l, p in takes_:
            k = 10**((want-l)/20); spots.append([round(len(tape)/RATE, 5), round(len(a)/RATE, 5)])
            tape.extend(x*k for x in a); tape.extend([0]*int(.12*RATE))
            rows.append((name, f, len(a)/RATE, old, l+20*math.log10(k*gain), 20*math.log10(p*k*gain)))
        bank[name] = {'gain': round(gain, 4), 'takes': spots}
    write('/tmp/bank.wav', tape)
    subprocess.run(['ffmpeg','-v','error','-y','-i','/tmp/bank.wav','-sample_fmt','s16','-compression_level','12',out],check=True)
    open('bank.js','w').write('// Written by tools/bank.py. Start and length of every take in sounds.flac, in seconds. All were made with Codex Sound.\nexport const BANK = {\n'+''.join(f"    {n}: {json.dumps(b)},\n" for n,b in bank.items())+'}\n')
    print('| Sound | Recording | Length s | Old dB | New dB | New peak dB |\n|---|---|---|---|---|---|')
    for r in rows: print(f'| {r[0]} | {r[1]} | {r[2]:.2f} | {r[3]:.1f} | {r[4]:.1f} | {r[5]:.1f} |')
    print(f'{len(tape)/RATE:.1f} s, {os.path.getsize(out)//1024} KB')

def write(path, a):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(RATE),'-ac','1','-i','-','-c:a','pcm_f32le',path],input=array.array('f',a).tobytes(),check=True)

if __name__ == '__main__' and sys.argv[1] == 'build': build(sys.argv[2])
elif __name__ == '__main__':
    for p in sorted(f for d in sys.argv[1:] for f in glob.glob(d+'/*.wav')):
        a, k = read(p), read(p,K); m = max(map(abs,a))
        print(os.path.basename(p).ljust(16), f'peak {20*math.log10(m+1e-9):6.1f}', ' '.join(f'{s/RATE:.2f}+{(t-s)/RATE:.2f}@{loud(k[s:t]):.0f}' for s,t in takes(a)))
