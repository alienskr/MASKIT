const $=id=>document.getElementById(id)
const canvas=$('canvas')
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const rad=a=>a*Math.PI/180
const defaults={size:25,angle:0,plate:false,color:'#161616'}
let base, filename, brush, prefs={...defaults}, layers=[], selected=null, past=[], future=[]
let view={w:1,h:1,scale:1,x:0,y:0}, drag, spaceKey=false, dirty=false
let pending, rendering=false, loading=false, libraryDrag=null
let viewDirty=true
function tell(msg){
 document.querySelector('.ef-toast')?.remove()
 toast(msg,2600)
}
function ask(question,detail){
 $('question').textContent=question
 $('detail').textContent=detail
 const d=$('confirm')
 d.returnValue=''
 d.showModal()
 return new Promise(resolve=>d.addEventListener('close',()=>resolve(d.returnValue==='yes'),{once:true}))
}
function snapshot(){
 return {items:layers.map(l=>({...l})),idx:layers.indexOf(selected)}
}
function commit(state=snapshot()){
 past.push(state)
 if(past.length>70)past.shift()
 future=[]
 dirty=true
}
function historyMove(source,dest){
 if(!source.length||drag)return
 dest.push(snapshot())
 const state=source.pop()
 layers=state.items
 selected=layers[state.idx]||null
 dirty=true
 sync()
}
function mutate(fn){
 if(!selected)return
 commit()
 fn(selected)
 sync()
}
function setRange(id,value,unit){
 const input=$(id)
 input.value=value
 input.style.setProperty('--pct',((input.value-input.min)/(input.max-input.min)*100)+'%')
 $(id+'Out').textContent=Math.round(value)+unit
}
function sync(){
 const config=selected||prefs
 setRange('size',config.size,'%')
 setRange('angle',config.angle,'°')
 $('plate').checked=config.plate
 $('plateColor').value=config.color
 $('total').textContent=String(layers.length).padStart(2,'0')
 $('actions').hidden=!selected
 $('front').disabled=selected===layers.at(-1)
 $('back').disabled=selected===layers[0]
 $('undo').disabled=!past.length
 $('redo').disabled=!future.length
 for(const id of ['zoom','fit','minus','plus','export'])$(id).disabled=!base
 for(const tile of document.querySelectorAll('.tile'))tile.setAttribute('aria-pressed',String(tile.asset===(selected||brush)?.asset))
 canvas.style.cursor=spaceKey?'grab':brush?'crosshair':'default'
 redraw()
}
function redraw(changedView=false){
 if(changedView)viewDirty=true
 if(!base||rendering)return
 rendering=true
 requestAnimationFrame(()=>{rendering=false;draw()})
}
function fit(){
 if(!base)return
 const pad=view.w<520?28:72
 view.scale=Math.min((view.w-pad)/base.width,(view.h-pad)/base.height)
 view.scale=Math.max(.00001,view.scale)
 view.x=(view.w-base.width*view.scale)/2
 view.y=(view.h-base.height*view.scale)/2
 redraw(true)
}
function resize(){
 const w=$('board').clientWidth,h=$('board').clientHeight
 if(!w||!h)return
 const d=Math.min(devicePixelRatio||1,2)
 canvas.width=Math.round(w*d)
 canvas.height=Math.round(h*d)
 view.w=w;view.h=h
 fit()
}
function limitPan(){
 for(const [key,size,dim] of [['x','w','width'],['y','h','height']]){
   const len=base[dim]*view.scale, edge=Math.min(60,len/2)
   view[key]=clamp(view[key],edge-len,view[size]-edge)
 }
}
function zoom(k,x=view.w/2,y=view.h/2){
 if(!base||drag||libraryDrag)return
 const min=Math.min(view.w/base.width,view.h/base.height)
 const next=clamp(k*view.scale,Math.min(.1,min*.25),Math.max(10,min*3))
 view.x=x-(x-view.x)*next/view.scale
 view.y=y-(y-view.y)*next/view.scale
 view.scale=next
 limitPan()
 redraw(true)
}
function dimensions(layer){
 const w=base.width*layer.size/100
 return [w,w/layer.ratio]
}
function placeInView(l){
 l.x=clamp(l.x,0,base.width)
 l.y=clamp(l.y,0,base.height)
}
function drawLayer(c,l){
 const [w,h]=dimensions(l)
 c.save()
 c.translate(l.x,l.y);c.rotate(rad(l.angle))
 if(l.plate){
  c.fillStyle=l.color
  c.fillRect(-w/2,-h/2,w,h)
 }
 c.drawImage(l.asset.img,-w/2,-h/2,w,h)
 c.restore()
}
// Both preview and final output use the same original-pixel coordinates.
function compose(c,jpg=false){
 c.save()
 c.beginPath();c.rect(0,0,base.width,base.height);c.clip()
 if(jpg){c.fillStyle='#fff';c.fillRect(0,0,base.width,base.height)}
 c.drawImage(base,0,0)
 for(const layer of layers)drawLayer(c,layer)
 c.restore()
}
function handles(w,h){
 const a=w/2,b=h/2
 const p=[[-a,-b],[a,-b],[a,b],[-a,b]]
 if(w>46)p.push([0,-b],[0,b])
 if(h>46)p.push([-a,0],[a,0])
 p.push([0,-b-28,'rotate'])
 return p
}
// Rasterize only when the view or the membership of a static stack changes.
// Editing always targets the isolated selection, never a cached stack member.
function paintStatic(surface,items){
 const old=surface.items
 if(!viewDirty&&old&&old.length===items.length&&items.every((l,i)=>old[i]===l))return
 surface.items=items
 surface.hidden=!items.length
 if(!items.length)return
 if(surface.width!==canvas.width)surface.width=canvas.width
 if(surface.height!==canvas.height)surface.height=canvas.height
 const c=surface.getContext('2d')
 c.resetTransform()
 c.clearRect(0,0,surface.width,surface.height)
 c.save()
 c.scale(canvas.width/view.w,canvas.height/view.h)
 c.translate(view.x,view.y)
 c.scale(view.scale,view.scale)
 c.imageSmoothingQuality=drag?.kind==='pan'?'low':'high'
 if(surface===canvas)c.drawImage(base,0,0)
 else{
  c.beginPath();c.rect(0,0,base.width,base.height);c.clip()
  for(const l of items)drawLayer(c,l)
 }
 c.restore()
}
function bounds(){
 const {x,y,scale,w,h}=view
 return [Math.max(0,y),Math.max(0,w-x-base.width*scale),Math.max(0,h-y-base.height*scale),Math.max(0,x)]
}
function sizeBox(el,w,h){
 el.style.width=w+'px'
 el.style.height=h+'px'
}
function sprite(el,l,w,h){
 // Keep one display-sized bitmap. CSS handles translation, scaling and rotation.
 const d=Math.min(devicePixelRatio||1,2)
 const scale=Math.min(d,2048/Math.max(w,h))
 const sw=Math.max(1,Math.ceil(w*scale)),sh=Math.max(1,Math.ceil(h*scale))
 const sizing=drag?.kind==='resize'||pending
 if(el.asset!==l.asset||(!sizing&&(sw!==el.width||sh!==el.height))){
  el.asset=l.asset
  el.width=sw;el.height=sh
  const c=el.getContext('2d')
  c.imageSmoothingQuality='high'
  c.drawImage(l.asset.img,0,0,sw,sh)
 }
 el.style.backgroundColor=l.plate?l.color:'transparent'
 sizeBox(el,w,h)
}
function transform(x,y,angle){
 return 'translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) rotate('+angle+'deg)'
}
const frame=$('frame'),moving=$('moving')
function moveSelection(){
 const x=view.x+selected.x*view.scale,y=view.y+selected.y*view.scale
 moving.style.transform=frame.style.transform=transform(x,y,selected.angle)
 const top=y>view.h*.65
 if($('actions').atTop!==top){
  $('actions').atTop=top
  $('actions').style.top=top?'10px':'auto'
  $('actions').style.bottom=top?'auto':'10px'
 }
}
function draw(){
 if(viewDirty){
  $('zoom').textContent=(view.scale<.1?(view.scale*100).toFixed(1):Math.round(view.scale*100))+'%'
  paintStatic(canvas,[base])
  $('clip').style.clipPath='inset('+bounds().join('px ')+'px)'
 }
 const idx=layers.indexOf(selected)
 paintStatic($('lower'),idx<0?layers.slice():layers.slice(0,idx))
 paintStatic($('upper'),idx<0?[]:layers.slice(idx+1))
 viewDirty=false
 $('clip').hidden=frame.hidden=!selected
 if(!selected)return
 const [w,h]=dimensions(selected).map(n=>n*view.scale)
 sprite(moving,selected,w,h)
 if(frame.w!==w||frame.h!==h){
  frame.w=w;frame.h=h
  sizeBox(frame,w,h)
  frame.replaceChildren(...handles(w,h).map(([x,y])=>{
   const handle=document.createElement('i')
   handle.style.left=(w/2+x-1)+'px'
   handle.style.top=(h/2+y-1)+'px'
   return handle
  }))
 }
 moveSelection()
}
function paintPoint(e,box=canvas.getBoundingClientRect()){
 return {x:(e.clientX-box.left-view.x)/view.scale,y:(e.clientY-box.top-view.y)/view.scale}
}
function local(p,l){
 const a=rad(l.angle),x=p.x-l.x,y=p.y-l.y
 return [x*Math.cos(a)+y*Math.sin(a),y*Math.cos(a)-x*Math.sin(a)]
}
function hit(p,touch){
 if(selected){
  const [x,y]=local(p,selected).map(q=>q*view.scale)
  const [w,h]=dimensions(selected).map(q=>q*view.scale)
  const handle=handles(w,h).find(([u,v])=>Math.hypot(u-x,v-y)<Math.min(touch?22:11,Math.max(7,Math.min(w,h)*.38)))
  if(handle)return {kind:handle[2]||'resize',handle,layer:selected}
 }
 for(let i=layers.length-1;i>=0;i--){
  const layer=layers[i], [x,y]=local(p,layer),[w,h]=dimensions(layer)
  if(Math.abs(x)<=w/2&&Math.abs(y)<=h/2)return {kind:'move',layer}
 }
 return null
}
function aspect(img){
 return img.naturalWidth ? img.naturalWidth/img.naturalHeight : img.width/img.height
}
function newLayer(p,asset){
 const ratio=aspect(asset.img)
 const l={...prefs,...p,asset,ratio}
 l.size=Math.min(l.size,base.height*ratio/base.width*85)
 return l
}
function stamp(p,asset=brush?.asset){
 if(!base||!asset)return
 const l=newLayer(p,asset)
 placeInView(l)
 layers.push(l)
 selected=l
}
canvas.onpointerdown=e=>{
 if(!base||drag||libraryDrag||e.button>1)return
 e.preventDefault()
 canvas.focus({preventScroll:true})
 canvas.setPointerCapture(e.pointerId)
 const box=canvas.getBoundingClientRect()
 const p=paintPoint(e,box)
 const target=hit(p,e.pointerType==='touch')
 const before=snapshot()
 let kind='pan'
 if(!spaceKey&&e.button===0){
  if(target){selected=target.layer;kind=target.kind}
  else if(brush&&p.x>=0&&p.y>=0&&p.x<=base.width&&p.y<=base.height){
   stamp(p);kind='new'
  }else selected=null
 }
 drag={id:e.pointerId,kind,p,box,before,handle:target?.handle,start:{...selected},cx:e.clientX,cy:e.clientY,x:view.x,y:view.y,changed:kind==='new'}
 sync()
}
function stretch(p){
 const {start,handle}=drag
 const [w,h]=dimensions(start)
 const [ax,ay]=handle.map(Math.sign)
 const [dx,dy]=local(p,start)
 let width=ax?Math.max(1,ax*dx+w/2):w
 let height=ay?Math.max(1,ay*dy+h/2):h
 if(ax&&ay){
  const s=(width*w+height*h)/(w*w+h*h)
  width=w*s;height=h*s
 }
 width=clamp(width,1,base.width*1.5)
 height=clamp(height,1,base.height*3)
 const a=rad(start.angle),x=ax*(width-w)/2,y=ay*(height-h)/2
 selected.x=start.x+x*Math.cos(a)-y*Math.sin(a)
 selected.y=start.y+x*Math.sin(a)+y*Math.cos(a)
 selected.size=width/base.width*100
 selected.ratio=width/height
 placeInView(selected)
}
canvas.onpointermove=e=>{
 if(!base)return
 const p=paintPoint(e,drag?.box)
 if(!drag){
  const kind=hit(p,false)?.kind
  canvas.style.cursor=spaceKey?'grab':kind==='rotate'?'grab':kind==='resize'?'nwse-resize':kind?'move':brush?'crosshair':'grab'
  return
 }
 if(drag.id!==e.pointerId)return
 const {start,kind}=drag
 if(!drag.changed&&e.clientX===drag.cx&&e.clientY===drag.cy)return
 if(kind==='pan'){
  view.x=drag.x+e.clientX-drag.cx;view.y=drag.y+e.clientY-drag.cy
  limitPan();redraw(true);return
 }
 drag.changed=true
 if(kind==='resize'){
  stretch(p)
  setRange('size',selected.size,'%')
 }
 else if(kind==='rotate'){
  const deg=Math.atan2(p.y-start.y,p.x-start.x)*180/Math.PI+90
  selected.angle=Math.round(deg>180?deg-360:deg)
  setRange('angle',selected.angle,'°')
 }else{
  selected.x=start.x+p.x-drag.p.x;selected.y=start.y+p.y-drag.p.y
  placeInView(selected)
  moveSelection()
  return
 }
 redraw()
}
function endDrag(e){
 if(!drag||drag.id!==e.pointerId)return
 if(e.type==='pointerup')canvas.onpointermove(e)
 if(drag.kind==='pan')viewDirty=true
 if(drag.changed)commit(drag.before)
 drag=null
 sync()
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=endDrag
canvas.addEventListener('wheel',e=>{
 e.preventDefault()
 zoom(Math.exp(-Math.sign(e.deltaY)*.14),e.offsetX,e.offsetY)
},{passive:false})
$('plus').onclick=()=>zoom(1.25)
$('minus').onclick=()=>zoom(.8)
$('zoom').onclick=()=>zoom(1/view.scale)
$('fit').onclick=fit
$('undo').onclick=()=>historyMove(past,future)
$('redo').onclick=()=>historyMove(future,past)
$('finish').onclick=()=>{selected=null;sync()}
$('del').onclick=()=>mutate(l=>{layers.splice(layers.indexOf(l),1);selected=null})
$('clone').onclick=()=>mutate(l=>{
 const d=Math.min(base.width,base.height)*.04
 selected={...l,x:l.x+d,y:l.y+d}
 placeInView(selected);layers.push(selected)
})
for(const id of ['front','back'])$(id).onclick=()=>mutate(l=>{
 layers.splice(layers.indexOf(l),1)
 if(id==='front')layers.push(l)
 else layers.unshift(l)
})
for(const id of ['size','angle','plate','plateColor']){
 const control=$(id)
 control.oninput=()=>{
  if(selected&&!pending){commit();pending=true}
  const config=selected||prefs
  if(id==='plateColor'){config.plate=true;config.color=control.value}
  else config[id]=id==='plate'?control.checked:+control.value
  sync()
 }
 control.onchange=control.onblur=()=>{pending=false;redraw()}
}
$('reset').onclick=()=>{
 if(selected)mutate(l=>Object.assign(l,defaults,{ratio:aspect(l.asset.img)}))
 else{prefs={...defaults};sync()}
}
function choose(asset){
 brush={asset}
 selected=null
 sync()
 if(base){
  if(matchMedia('(max-width:760px)').matches)$('board').scrollIntoView({block:'nearest'})
  canvas.focus({preventScroll:true})
 }
}
// Use pointer capture instead of HTML file drag/drop. Nothing enters the
// document or undo stack until the pointer is released over the actual image.
const carry=$('carry'),ghost=$('ghost')
function cancelLibraryDrag(){
 const d=libraryDrag
 if(!d)return
 libraryDrag=null
 carry.hidden=true
 document.body.classList.remove('carrying')
 if(d.btn.hasPointerCapture(d.id))d.btn.releasePointerCapture(d.id)
}
function libraryMove(e){
 const d=libraryDrag
 if(!d||e.pointerId!==d.id)return
 if(!d.started){
  if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<4)return
  d.started=true
  d.btn.skipClick=true
  if(!base){tell('请先打开要遮挡的图片。');return}
  d.layer=newLayer({x:0,y:0},d.asset)
  d.box=canvas.getBoundingClientRect()
  const [w,h]=dimensions(d.layer).map(n=>n*view.scale)
  d.w=w;d.h=h
  sprite(ghost,d.layer,w,h)
  carry.hidden=false
  document.body.classList.add('carrying')
 }
 if(!d.layer)return
 const box=d.box
 const p=paintPoint(e,box)
 const valid=e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom&&
   p.x>=0&&p.y>=0&&p.x<=base.width&&p.y<=base.height
 if(valid!==d.valid){
  d.valid=valid
  carry.classList.toggle('valid',valid)
  const [t,r,b,l]=bounds()
  carry.style.clipPath=valid?'inset('+(box.top+t)+'px '+(innerWidth-box.right+r)+'px '+(innerHeight-box.bottom+b)+'px '+(box.left+l)+'px)':'none'
  d.factor=valid?1:Math.min(1,80/Math.max(d.w,d.h))
 }
 ghost.style.transform=transform(e.clientX,e.clientY,d.layer.angle)+' scale('+d.factor+')'
 return valid?p:null
}
function draggableSticker(btn,getAsset){
 btn.ondragstart=e=>e.preventDefault()
 btn.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||drag||libraryDrag||loading||btn.disabled)return
  btn.skipClick=false
  btn.setPointerCapture(e.pointerId)
  libraryDrag={btn,id:e.pointerId,asset:getAsset(),x:e.clientX,y:e.clientY,started:false}
 }
 btn.onpointermove=libraryMove
 btn.onpointerup=e=>{
  const d=libraryDrag
  if(!d||e.pointerId!==d.id)return
  const p=libraryMove(e)
  cancelLibraryDrag()
  if(!p)return
  commit()
  brush={asset:d.asset}
  stamp(p,d.asset)
  canvas.focus({preventScroll:true})
  sync()
 }
 btn.onpointercancel=btn.onlostpointercapture=e=>{
  if(libraryDrag?.id===e.pointerId)cancelLibraryDrag()
 }
 btn.addEventListener('click',e=>{
  if(btn.skipClick&&e.detail){
   e.preventDefault()
   e.stopImmediatePropagation()
  }
  btn.skipClick=false
 },true)
}
window.addEventListener('blur',cancelLibraryDrag)
window.addEventListener('resize',cancelLibraryDrag)
document.addEventListener('scroll',cancelLibraryDrag,true)
document.addEventListener('wheel',e=>{
 if(libraryDrag?.started)e.preventDefault()
},{passive:false})
function showTab(id){
 for(const btn of document.querySelectorAll('[data-tab]')){
  const active=btn.dataset.tab===id
  btn.setAttribute('aria-pressed',String(active))
  $(btn.dataset.tab).hidden=!active
 }
 if(id==='type')buildText()
}
for(const btn of document.querySelectorAll('[data-tab]'))btn.onclick=()=>showTab(btn.dataset.tab)
function tile(asset,parent,index=0){
 const box=document.createElement('div')
 box.className='tileBox'
 box.style.setProperty('--i',Math.min(index,5))
 const btn=document.createElement('button')
 btn.className=asset.hana?'tile hana':'tile'
 btn.asset=asset
 btn.title=asset.name
 btn.setAttribute('aria-label',asset.name)
 btn.setAttribute('aria-pressed','false')
 btn.onclick=()=>choose(asset)
 draggableSticker(btn,()=>asset)
 const img=asset.thumb||asset.img
 img.classList.add('ef-in-come')
 img.draggable=false
 if(img instanceof HTMLImageElement)img.alt=''
 box.append(btn);btn.append(img)
 if(parent.id==='uploads'){
  const remove=document.createElement('button')
  remove.className='bare remove'
  remove.innerHTML=icon('x')
  remove.title='移除贴纸'
  remove.setAttribute('aria-label','移除 '+asset.name)
  remove.onclick=async()=>{
   if(!await ask('从贴纸库移除？','已放在图片上的贴纸会保留。'))return
   try{
    if(asset.key!==undefined)await libraryOperation('delete',asset.key)
    if(brush?.asset===asset)brush=null
    box.remove()
    sync()
   }catch{tell('无法移除，请检查浏览器存储权限。')}
  }
  box.append(remove)
 }
 parent.append(box)
 return btn
}
async function builtins(){
 const assets=await Promise.all(stickers.map(async([name,w,h,art])=>{
  const img=new Image()
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w*12+'" height="'+h*12+'" viewBox="0 0 '+w+' '+h+'" fill="'+ink+'">'+art+'</svg>'
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
  await img.decode()
  return {name,img}
 }))
 const faces=await Promise.all(hana.map(async([name,src])=>{
  const original=new Image()
  original.src=src
  await original.decode()
  // Resolve near-opaque pixels in the sticker body to a solid fill. Keep
  // transparent margins and anti-aliased edges for the cutout silhouette.
  const img=document.createElement('canvas')
  img.width=original.naturalWidth
  img.height=original.naturalHeight
  const c=img.getContext('2d')
  c.drawImage(original,0,0)
  const rgba=c.getImageData(0,0,img.width,img.height)
  for(let i=3;i<rgba.data.length;i+=4){
   if(rgba.data[i]>225)rgba.data[i]=255
   else if(rgba.data[i]<20)rgba.data[i]=0
  }
  c.putImageData(rgba,0,0)
  return {name,img,thumb:original,hana:true}
 }))
 ;[...faces,...assets].forEach((asset,i)=>tile(asset,$('built'),i))
 if(!brush)choose(faces[0]||assets[0])
}
let textAsset
function buildText(){
 const value=$('words').value.trim()
 const img=document.createElement('canvas')
 const c=img.getContext('2d')
 const font='800 132px Saira,"Microsoft YaHei",sans-serif'
 c.font=font
 img.width=Math.ceil(c.measureText(value).width)+100
 img.height=216
 c.font=font
 c.fillStyle=$('bg').value
 c.fillRect(0,0,img.width,img.height)
 c.fillStyle=$('fg').value
 c.textBaseline='middle'
 c.fillText(value,50,img.height/2+6)
 textAsset={name:value,img}
 $('textPreview').replaceChildren(img)
 $('useText').disabled=$('textPreview').disabled=!value
}
for(const id of ['words','bg','fg'])$(id).oninput=buildText
draggableSticker($('textPreview'),()=>textAsset)
$('textPreview').onclick=$('useText').onclick=()=>{
 choose(textAsset)
 tell(base?'点击图片放置文字。':'打开图片后即可放置文字。')
}
$('words').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('useText').click()}

// Only images explicitly imported to the sticker library are persisted.
let dbPromise
function getDB(){
 if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
  const req=indexedDB.open('maskit-local-library',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('stickers',{autoIncrement:true})
  req.onsuccess=()=>resolve(req.result)
  req.onerror=req.onblocked=()=>reject(req.error)
 })
 return dbPromise
}
async function libraryOperation(action,data){
 const db=await getDB()
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('stickers',action==='read'?'readonly':'readwrite')
  const table=tx.objectStore('stickers')
  const results=[]
  const req=action==='read'?table.openCursor():table[action](data)
  if(action==='read')req.onsuccess=()=>{
   const row=req.result
   if(row){results.push({file:row.value,key:row.key});row.continue()}
  }
  tx.oncomplete=()=>resolve(action==='read'?results:req.result)
  tx.onabort=()=>reject(tx.error)
 })
}
function noStore(){
 $('storage').textContent='浏览器未能保存贴纸。未保存的贴纸仅本次可用。'
}
async function decode(file){
 if(!file||!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('请选择 PNG、JPG 或 WebP 图片。')
 const img=await createImageBitmap(file).catch(()=>null)
 if(!img)throw Error('图片读取失败，请检查文件是否完整。')
 if(img.width*img.height>64000000||Math.max(img.width,img.height)>16384){
  img.close();throw Error('图片过大，请先缩到 6400 万像素以内，单边不超过 16384 像素。')
 }
 return img
}
async function customAsset(file,key){
 const raw=await decode(file)
 const scale=Math.min(1,2048/Math.max(raw.width,raw.height))
 const img=document.createElement('canvas')
 img.width=Math.max(1,Math.round(raw.width*scale))
 img.height=Math.max(1,Math.round(raw.height*scale))
 const c=img.getContext('2d')
 c.imageSmoothingQuality='high'
 c.drawImage(raw,0,0,img.width,img.height)
 raw.close()
 return {name:file.name||'自定义贴纸',img,key}
}
async function restoreLibrary(){
 try{
  for(const {file,key} of await libraryOperation('read')){
   try{tile(await customAsset(file,key),$('uploads'))}catch{tell('部分自定义贴纸无法读取。')}
  }
 }catch{noStore()}
}
async function addFiles(files){
 if(!files.length)return
 showTab('mine')
 let first
 for(const file of files){
  try{
   const asset=await customAsset(file)
   try{asset.key=await libraryOperation('add',file)}catch{noStore()}
   tile(asset,$('uploads'))
   first??=asset
  }catch(e){tell(e.message)}
 }
 if(first){
  choose(first)
  $('uploads').scrollTop=$('uploads').scrollHeight
 }
}
async function openFile(file){
 if(!file||loading||drag||libraryDrag||document.querySelector('dialog[open]'))return
 loading=true
 $('open').setAttribute('aria-busy','true')
 try{
  const decoded=await decode(file)
  if(dirty&&!await ask('替换当前图片？','未导出的编辑内容将丢失。')){
   decoded.close();return
  }
  base?.close()
  base=decoded
  filename=(file.name||'截图').replace(/\.[^.]+$/,'')
  past=[];future=[];layers=[];selected=null;dirty=false
  $('empty').hidden=true
  canvas.hidden=false
  $('meta').textContent=base.width+' × '+base.height+' PX'
  $('meta').title=file.name
  $('open').querySelector('span').textContent='更换图片'
  resize();sync()
  canvas.focus({preventScroll:true})
  if(!still.matches)canvas.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],{duration:360,easing:MECH})
 }catch(e){tell(e.message)}
 finally{loading=false;$('open').removeAttribute('aria-busy')}
}
$('open').onclick=()=>$('source').click()
$('board').onclick=()=>{if(!base)$('source').click()}
$('source').onchange=e=>{openFile(e.target.files[0]);e.target.value=''}
$('import').onclick=$('addfile').onclick=()=>$('stickers').click()
$('stickers').onchange=e=>{addFiles([...e.target.files]);e.target.value=''}
document.addEventListener('paste',e=>{
 if(document.querySelector('dialog[open]')||e.target===$('words'))return
 const file=e.clipboardData.files[0]
 if(file){e.preventDefault();openFile(file)}
})
function dropClear(){$('drop').hidden=true;$('mine').classList.remove('over')}
document.addEventListener('dragover',e=>{
 e.preventDefault()
 if(document.querySelector('dialog[open]'))return
 const mine=e.target.closest('#mine,#import')
 $('drop').hidden=!!mine
 $('mine').classList.toggle('over',!!mine)
})
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)dropClear()})
document.addEventListener('drop',e=>{
 e.preventDefault()
 dropClear()
 if(document.querySelector('dialog[open]'))return
 const files=[...e.dataTransfer.files]
 if(e.target.closest('#mine,#import'))addFiles(files)
 else openFile(files[0])
})
function preview(){
 if(!base)return
 const c=$('preview'),s=Math.min(1,960/base.width,720/base.height)
 c.width=Math.max(1,Math.round(base.width*s));c.height=Math.max(1,Math.round(base.height*s))
 const context=c.getContext('2d')
 context.scale(c.width/base.width,c.height/base.height)
 const jpg=document.querySelector('[name=format]:checked').value==='jpeg'
 compose(context,jpg)
 $('resolution').textContent=base.width+' × '+base.height+' PX / '+(jpg?'JPG 白底':'PNG')
}
$('export').onclick=preview
document.querySelectorAll('[name=format]').forEach(r=>r.onchange=preview)
const nativeHost=location.hostname==='maskit.example'&&window.chrome?.webview
function saveNative(link){
 return new Promise(resolve=>{
  const done=e=>{
   if(!['saved','cancel','failed'].includes(e.data))return
   nativeHost.removeEventListener('message',done)
   URL.revokeObjectURL(link.href)
   resolve(e.data)
  }
  nativeHost.addEventListener('message',done)
  link.click()
 })
}
$('download').onclick=async()=>{
 const btn=$('download')
 if(!base||btn.disabled)return
 btn.disabled=true;btn.setAttribute('aria-busy','true')
 const result=document.createElement('canvas')
 try{
  result.width=base.width;result.height=base.height
  const c=result.getContext('2d')
  const format=document.querySelector('[name=format]:checked').value
  c.imageSmoothingQuality='high'
  compose(c,format==='jpeg')
  if(c.isContextLost?.())throw Error()
  const blob=await new Promise(resolve=>result.toBlob(resolve,'image/'+format,.96))
  if(!blob)throw Error()
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download=filename+'-遮挡.'+(format==='jpeg'?'jpg':'png')
  if(nativeHost){
   const status=await saveNative(a)
   if(status==='cancel')return
   if(status!=='saved')throw Error()
  }else{
   a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  dirty=false
  await closeDialog($('save'))
  flashDone($('export'))
  tell(nativeHost?'图片已保存。':'图片已生成，请查看浏览器下载。')
 }catch{
  await closeDialog($('save'))
  tell('导出失败，请检查图片尺寸和保存位置。')
 }finally{
  result.width=0
  btn.disabled=false
  btn.removeAttribute('aria-busy')
 }
}
document.addEventListener('keydown',e=>{
 if(libraryDrag){
  if(e.key==='Escape'){libraryDrag.btn.skipClick=true;cancelLibraryDrag()}
  e.preventDefault()
  return
 }
 if(document.querySelector('dialog[open]')||e.target===$('words')||drag||e.isComposing)return
 const key=e.key.toLowerCase()
 if(e.ctrlKey||e.metaKey){
  const id=({z:e.shiftKey?'redo':'undo',y:'redo',o:'open',s:'export',d:selected?'clone':null})[key]
  if(id){e.preventDefault();$(id).click()}
  return
 }
 if(!base)return
 if(key==='escape'){selected=null;brush=null;sync();return}
 if(e.target.matches('input'))return
 if(key===' '&&!e.target.closest('button')){e.preventDefault();spaceKey=true;canvas.style.cursor='grab'}
 if(key==='0')fit()
 if(key==='['||key===']'){
  if(!layers.length)return
  const idx=layers.indexOf(selected)
  selected=layers[(idx+(key===']'?1:idx<0?0:-1)+layers.length)%layers.length]
  sync()
 }
 if(key==='enter'&&e.target===canvas&&brush){
  commit()
  stamp({x:(view.w/2-view.x)/view.scale,y:(view.h/2-view.y)/view.scale})
  sync()
 }
 if(!selected)return
 if(key==='delete'||key==='backspace'){e.preventDefault();$('del').click()}
 const move=({arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]})[key]
 if(move){
  e.preventDefault()
  const step=e.shiftKey?10:1
  mutate(l=>{l.x+=step*move[0];l.y+=step*move[1];placeInView(l)})
 }
})
function releaseSpace(){spaceKey=false;canvas.style.cursor=brush?'crosshair':'default'}
window.addEventListener('keyup',e=>{if(e.key===' ')releaseSpace()})
window.addEventListener('blur',releaseSpace)
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}})
wireTheme()
wireDialogs()
new ResizeObserver(resize).observe($('board'))
sync()
builtins().catch(()=>tell('内置贴纸载入失败。'))
restoreLibrary()
