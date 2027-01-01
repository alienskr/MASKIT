// The clock also drives frame-by-frame capture, so slow replay uses the same poses.
;(()=>{
 const by=id=>document.getElementById("mk-"+id)
 const root=document.documentElement,cover=by("intro")
 const draw=createMaskitIntro()
 cover.hidden=false
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const film=new URLSearchParams(location.search).has('film')
 const duration=1000
 let raf=0,playing=false,now=0,start=0,speed=1,paused=false
 function paint(t){now=t;draw(t)}
 function stop(){
   cancelAnimationFrame(raf)
   playing=paused=false
   cover.hidden=true
   root.classList.remove('mk-boot')
   document.querySelectorAll('.ef-in-power,.ef-in-come,.ef-in-sweep').forEach(node=>{
     node.classList.remove('ef-in-power','ef-in-come','ef-in-sweep')
   })
 }
 function tick(time){
   if(!start)start=time
   const t=(time-start)*speed
   if(t>=duration){stop();return}
   paint(t)
   raf=requestAnimationFrame(tick)
 }
 function play(rate=1){
   if(reduce.matches){
     stop()
     if(!film)tell('已按系统设置减少动态效果。')
     return
   }
   cancelAnimationFrame(raf)
   playing=true;paused=false;speed=rate;start=0
   cover.hidden=false
   paint(0)
   raf=requestAnimationFrame(tick)
 }
 by('play').onclick=()=>play(1)
 by('slow').onclick=()=>play(.5)
 cover.onclick=stop
 reduce.addEventListener('change',()=>{if(reduce.matches)stop()})
 document.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target.matches('input,textarea')||document.querySelector('dialog[open]'))return
   const key=e.key.toLowerCase()
   if(!playing&&(key!=='r'||drag||libraryDrag))return
   e.preventDefault()
   e.stopImmediatePropagation()
   if(e.repeat)return
   if(key==='r')play(e.shiftKey ? .5 : 1)
   if(key==='escape')stop()
   if(key===' '&&playing){
     paused=!paused
     if(paused)cancelAnimationFrame(raf)
     else{start=performance.now()-now/speed;raf=requestAnimationFrame(tick)}
   }
 },true)
 if(film){
   root.classList.add('mk-film')
   window.seekIntro=t=>{cover.hidden=t>=duration;paint(t)}
   paint(0)
 }else if(reduce.matches)stop()
 else{
   paint(0)
   Promise.race([document.fonts.load('900 71px Saira'),new Promise(r=>setTimeout(r,130))]).then(()=>play(),()=>play())
 }
})()
