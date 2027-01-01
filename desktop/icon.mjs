// Rasterize the existing MASKIT folded-sticker glyph at native Windows icon sizes.
import {writeFileSync} from 'node:fs'
const sizes=[16,20,24,32,40,48,64,128,256]
const dir=Buffer.alloc(6+sizes.length*16)
dir.writeUInt16LE(1,2)
dir.writeUInt16LE(sizes.length,4)
const parts=[dir]
let offset=dir.length
for(const [index,n] of sizes.entries()){
  const p=6+index*16,stride=Math.ceil(n/32)*4
  const img=Buffer.alloc(40+4*n*n+stride*n)
  dir[p]=dir[p+1]=n%256
  dir.writeUInt16LE(1,p+4)
  dir.writeUInt16LE(32,p+6)
  dir.writeUInt32LE(img.length,p+8)
  dir.writeUInt32LE(offset,p+12)
  offset+=img.length
  img.writeUInt32LE(40)
  img.writeUInt32LE(n,4)
  img.writeUInt32LE(n*2,8)
  img.writeUInt16LE(1,12)
  img.writeUInt16LE(32,14)
  img.writeUInt32LE(4*n*n,20)
  for(let row=0;row<n;row++)for(let col=0;col<n;col++){
    let count=0,black=0
    for(let k=0;k<64;k++){
      const x=(col+(k%8+.5)/8)*40/n,y=40-(row+((k>>3)+.5)/8)*40/n
      if(x<2||y<2||x>38||y>38)continue
      if(x>25&&y>25&&!(x>=28&&y>=28&&x+y<=66))continue
      count++
      const u=x+(y-11)*.5
      if(y>=11&&y<=25&&((u>=16&&u<=21)||(u>=24&&u<=29)))black++
    }
    const idx=40+(row*n+col)*4
    if(count){
      const f=black/count
      img[idx]=Math.round(22*f)
      img[idx+1]=Math.round(250-228*f)
      img[idx+2]=Math.round(255-233*f)
      img[idx+3]=Math.round(count*255/64)
    }else img[40+n*n*4+row*stride+(col>>3)]|=128>>(col%8)
  }
  parts.push(img)
}
writeFileSync(new URL('../app/MASKIT.ico',import.meta.url),Buffer.concat(parts))
