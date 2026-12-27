const button=document.getElementById('play'),canvas=document.querySelector('canvas')
let t0=performance.now(),t1=t0,frames=0,games=0,shot=0,moveAt=1.9,max=0,last=t0,errors=0,hidden=0
window.addEventListener('error',()=>errors++)
function act(x,y){
 canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:1,clientX:x,clientY:y}))
 canvas.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}))
}
function log(data){fetch('/log',{method:'POST',body:JSON.stringify(data)})}
function observe(now){
 const t=(now-t0)/1000;frames++;max=Math.max(max,now-last);last=now
 if(document.hidden)hidden++
 if(now-t1>=30000||t>=900){
 log({seconds:Math.round(t),fps:+(1000*frames/(now-t1)).toFixed(2),maxGap:Math.round(max),games,heap:performance.memory?.usedJSHeapSize,errors,hidden,width:canvas.width})
 t1=now;frames=max=hidden=0
 }
 if(t>=900)return
 const a=readTrial(),s=a[0]
 if(a[13]){games++;shot=0;moveAt=1.9;document.querySelector('#again').click()}
 else if(s>=moveAt){
 const r=canvas.getBoundingClientRect(),x=s<90?(Math.floor(s/3)%2?.28:.25):a[10].at(-1)?.lane===0?.77:.25
 act(r.x+x*r.width,r.y+(x===.25?.65:.525)*r.height);moveAt=s+3
 }else if(s>shot){
 const tag=[...document.querySelectorAll('#tags i')].find(i=>/CLICK|RUSHER|SPOTTER|CAPTAIN|SHIELD/i.test(i.innerText)&&i.getBoundingClientRect().top<innerHeight*.4)
 if(tag){let b=tag.getBoundingClientRect();act(b.x+b.width/2,b.y+b.height/2);shot=s+.86}
 }
 requestAnimationFrame(observe)
}
button.click();log({start:true});requestAnimationFrame(observe)
