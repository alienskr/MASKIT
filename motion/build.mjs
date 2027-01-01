import {readFileSync,writeFileSync} from 'node:fs'
const get=file=>readFileSync(new URL(file,import.meta.url),'utf8').trim()
const put=(s,tag,data)=>s.replace(tag,()=>data)
let html=get('../MASKIT.html')
  .replace(/<!-- startup -->[\s\S]*?<!-- \/startup -->/, '')
  .replace('<html lang=','<html class="mk-boot" lang=')
  .replaceAll('maskit-local-library','maskit-review-library')
  .replaceAll('maskit-theme','maskit-review-theme')
html=put(html,'</head>', '<style>\n'+get('intro.css')+'\n</style>\n</head>')

html=put(html,'<span class="space"></span>',`<span class="space"></span>
  <div id="mk-review" aria-label="入场动画预览">
    <button title="重播入场动画 (R)" aria-label="重播入场动画" id="mk-play"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 2v6h6M3 8a7.3 7.3 0 1 1 1 7"/></svg><span>重播入场</span></button>
    <button class="bare" title="半速重播 (Shift + R)" aria-label="半速重播" id="mk-slow">0.5×</button>
  </div>`)
html=put(html,'</body>', '<script>\n'+get('intro.js')+'\n</script>\n</body>')
writeFileSync(new URL('../MASKIT-Unlock.html',import.meta.url),html)
