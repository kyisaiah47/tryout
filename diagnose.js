import {Session} from 'node:inspector/promises'
import {readFileSync, writeFileSync} from 'node:fs'
import {start, tick} from './rules.js'
import {init} from './match.js'

const session = new Session()
session.connect()
await session.post('Debugger.enable')
session.on('Debugger.paused', ({params}) => {
    console.log('Breakpoint', params.callFrames[0].functionName, params.callFrames[0].location.lineNumber + 1)
    session.post('Debugger.resume')
})
const bp = await session.post('Debugger.setBreakpointByUrl', {
    urlRegex: '/match[.]js$',
    lineNumber: readFileSync('match.js', 'utf8').split('\n').findIndex(l => l.includes('let h = g.history'))
})
if (!bp.locations.length) throw Error('Unbound breakpoint')
let trial = start();
init(trial);
trial.t = 89.99;
trial.history = [2, 2, 2];
tick(trial, .02)
console.log('Clutch lane', trial.watch)
await session.post('Debugger.disable')
await session.post('Profiler.enable')
await session.post('Profiler.start')
await import('./proof.js')
const {profile} = await session.post('Profiler.stop')
writeFileSync('arena.cpuprofile', JSON.stringify(profile))
console.log('CPU samples', profile.samples.length)
console.log(profile.nodes.filter(n => n.callFrame.url.endsWith('match.js') || n.callFrame.url.endsWith('rules.js')).sort((a, b) => b.hitCount - a.hitCount).slice(0, 6).map(n => [n.callFrame.functionName, n.hitCount]))
session.disconnect()
