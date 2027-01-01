// The desktop app, standalone HTML and motion preview share a single timeline.
function createMaskitIntro(){
 const by=id=>document.getElementById('mk-'+id)
 const cover=by('intro'),stage=cover.querySelector('.mk-screen')
 const find=name=>cover.querySelector('.mk-'+name)
 const grid=find('grid'),beam=find('beam'),scan=find('scan'),raster=find('raster')
 const upper=find('top'),lower=find('bottom')
 const planes=by('planes'),guides=by('guides')
 const shift=(node,s)=>node.setAttribute('transform',s)
 const opacity=(node,o)=>node.style.opacity=Math.max(0,Math.min(1,o))
 const rows=Array.from({length:10},(_,i)=>{
   const node=document.createElementNS('http://www.w3.org/2000/svg','path')
   node.setAttribute('d','M-217 -125H217L0 250Z')
   node.setAttribute('stroke-width',2.1+i*.17)
   planes.insertBefore(node,guides)
   return node
 })
 const curve=(x1,y1,x2,y2)=>{
   function p(t,a,b){return t*(3*a*(1-t)*(1-t)+3*b*t*(1-t)+t*t)}
   return x=>{
     let lo=0,hi=1
     for(let i=0;i<13;i++){
       const mid=(lo+hi)/2
       if(p(mid,x1,x2)<x)lo=mid
       else hi=mid
     }
     return p((lo+hi)/2,y1,y2)
   }
 }
 const snap=curve(.16,1,.3,1),mech=curve(.7,0,.2,1),ease=curve(.2,.7,.1,1)
 function paint(t){
   const phase=(a,b,fn=ease)=>t<=a?0:t>=a+b?1:fn((t-a)/b)
   const slit=phase(38,218,mech),intro=phase(0,190,snap)
   const out=phase(570,300,mech),release=phase(665,335,mech)
   const linear=x=>x
   // Expand the FocusLock horizontal seam. Keep the screen opaque from frame one.
   stage.style.clipPath='inset('+(50*(1-slit))+'% 0%)'
   opacity(grid,.86*intro)
   opacity(stage,.88+.12*phase(125,150)-.15*phase(294,50)+.15*phase(344,70))
   opacity(raster,.52*(1-phase(30,540,linear)))
   const sweep=phase(115,415,linear)
   scan.style.transform='translateY('+(8+85*sweep)+'vh)'
   opacity(scan,.34*Math.sin(sweep*Math.PI))
   const flare=phase(534,192,mech)
   beam.style.transform='scaleX('+(t<500?intro:flare)+')'
   opacity(beam,t<500?1-phase(102,95):phase(534,90)*(1-phase(677,56)))
   // Nested planes untwist and peel away from the innermost edge first.
   rows.forEach((r,i)=>{
     const enter=phase(i*20,280,ease)
     const leave=phase(510+(9-i)*13,315,mech)
     const scale=(1-i*.066)*(1+(.28+.04*i)*(1-enter))*(1+leave*(1.95+.18*i))
     const angle=(i-4)*1.9+9*(1-enter)-leave*(11+i*.85)
     shift(r,'rotate('+angle+') scale('+scale+')')
     opacity(r,(1-i*.085)*Math.min(1,enter*2)*(1-leave))
   })
   const register=phase(103,208,mech)
   shift(guides,'rotate('+(-7.6-out*10)+') scale('+(1+.26*(1-register)+out*1.8)+')')
   opacity(guides,register*(1-out))
   // Lift and pivot the free end about the left post. The body folds into the app icon.
   const lift=phase(212,136,mech),turn=phase(286,159,mech),fold=phase(491,145,mech)
   const arc=by('arc'),body=by('case')
   opacity(by('lock'),phase(68,105)*(1-phase(620,110,mech)))
   // Project the centreline of the turning bow, keeping a constant tube thickness.
   const dx=22*Math.cos(Math.PI*turn),dy=-4*Math.sin(Math.PI*turn)
   const mid=-22+dx,end=mid+dx,u=.552285
   by('bow').setAttribute('d',[
     'M',-22,-36+18*lift-40*fold,'V',-75,
     'C',-22,-75-22*u,mid-u*dx,-97+dy*(1-u),mid,-97+dy,
     'C',mid+u*dx,-97+dy*(1+u),end,-75-22*u+2*dy,end,-75+2*dy,
     'V',-49+2*dy
   ].join(' '))
   shift(arc,'translate(0 '+(-29*lift+40*fold)+')')
   opacity(arc,1-phase(510,83,mech))
   shift(body,'translate(0 '+(-43-12*fold)+') scale(1 '+(.68+.32*fold)+')')
   shift(by('moat'),body.getAttribute('transform'))
   opacity(by('key'),1-phase(471,65,mech))
   opacity(by('stripes'),phase(488,115,mech))
   shift(by('stripes'),'translate('+(-8*(1-fold))+' 0)')
   const title=phase(87,195,snap),wipe=phase(578,135,mech)
   shift(by('type'),'translate(0 '+(64*(1-title)-70*wipe)+')')
   opacity(by('type'),title)
   const status=phase(303,145,snap)
   opacity(by('status'),status*(1-phase(550,110,mech)))
   shift(by('status'),'translate(0 '+(10*(1-status))+')')
   const distance=58*(1-title)+24*lift+140*wipe
   opacity(by('rails'),title*(1-wipe))
   shift(by('pin-l'),'translate('+(-distance)+' 0)')
   shift(by('pin-r'),'translate('+distance+' 0)')
   // Two opaque leaves separate to reveal the actual editor with its original content.
   const a=50*(1-release),b=100-a
   cover.style.clipPath=release===0?'none':'polygon(0 0,100% 0,100% '+a+'%,0 '+a+'%,0 '+b+'%,100% '+b+'%,100% 100%,0 100%)'
   upper.style.transform='translateY(calc('+(-50*release)+'vh - 3px))'
   lower.style.transform='translateY(calc('+(50*release)+'vh + 3px))'
   opacity(upper,phase(646,78)*(1-phase(803,147)))
   opacity(lower,phase(646,78)*(1-phase(803,147)))
 }
 return paint
}
