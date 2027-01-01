// Bundle the optional standalone browser copy. The desktop app reads app/ directly.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
const root=new URL('./',import.meta.url)
const read=file=>readFileSync(new URL('app/'+file,root),'utf8')
const data=(name,type)=>'data:'+type+';base64,'+readFileSync(new URL(name,root)).toString('base64')
let html=read('index.html')
  .replace('href="MASKIT.ico"',()=> 'href="'+data('app/MASKIT.ico','image/x-icon')+'"')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,file)=>{
    const css=read(file).replace('url(Saira.ttf)',()=> 'url('+data('app/Saira.ttf','font/ttf')+')')
    return '<style>\n'+css+'\n</style>'
  })
  .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>{
    let js=read(file)
    if(file==='hana.js'){
      const files=readdirSync(new URL('Hana/',root)).filter(name=>name.endsWith('.png'))
      const images=Object.fromEntries(files.map(n=>['../Hana/'+n,data('Hana/'+n,'image/png')]))
      js+='\nconst images='+JSON.stringify(images)+';\nfor(const item of hana)item[1]=images[item[1]];'
    }
    return '<script>\n'+js+'\n</script>'
  })
html=html.replace('</head>',()=> '<!-- '+read('Saira-OFL.txt')+' -->\n</head>')
writeFileSync(new URL('MASKIT.html',root),html)
