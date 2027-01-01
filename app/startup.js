// Run once per window. The editor and stickers load behind the cover.
;(()=>{
 const root=document.documentElement
 const cover=document.getElementById('mk-intro')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 if(reduced.matches || typeof createMaskitIntro!=='function'){
  cover.remove()
  return
 }
 const paint=createMaskitIntro()
 const events=new AbortController()
 const opts={signal:events.signal,capture:true}
 let frame,start
 const duration=1000
 function finish(){
  if(events.signal.aborted)return
  events.abort()
  clearTimeout(fallback)
  cancelAnimationFrame(frame)
  cover.remove()
  // Avoid playing the older panel entrances a second time on reveal.
  document.querySelectorAll('.ef-in-power,.ef-in-come,.ef-in-sweep').forEach(el=>{
   el.classList.remove('ef-in-power','ef-in-come','ef-in-sweep')
  })
  root.classList.remove('mk-boot')
 }
 function tick(time){
  start??=time
  const t=time-start
  if(t>=duration)return finish()
  paint(t)
  frame=requestAnimationFrame(tick)
 }
 const fallback=setTimeout(finish,duration+600)
 reduced.addEventListener('change',finish,opts)
 document.addEventListener('click',finish,opts)
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
   e.preventDefault()
   e.stopImmediatePropagation()
   finish()
  }else if(e.key==='Tab'||e.ctrlKey||e.metaKey)finish()
 },opts)
 // Let the existing paste and file-drop handlers consume the very first input.
 for(const type of ['paste','dragenter','drop'])document.addEventListener(type,finish,opts)
 paint(0)
 root.classList.add('mk-boot')
 cover.hidden=false
 document.fonts.load('900 71px Saira').catch(()=>{})
 frame=requestAnimationFrame(tick)
})()
