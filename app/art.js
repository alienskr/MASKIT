const paths={
 keyboard:'M2 5H22V19H2ZM6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8',
 moon:'M21 14A9.3 9.3 0 0 1 10 3a9.2 9.2 0 1 0 11 11Z',
 sun:'M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0Z',
 download:'M12 3v12m-5-5 5 5 5-5M3 15v6h18v-6',
 upload:'M12 16V3m-5 5 5-5 5 5M3 15v6h18v-6',
 folder:'M2 19V5H9L11 8H20V11M2 19H20L22 11H5Z',
 undo:'M9 5 3 10 9 15M4 10H14Q21 10 21 19',redo:'M15 5 21 10 15 15M20 10H10Q3 10 3 19',
 plus:'M5 12H19M12 5V19',minus:'M5 12H19',
 fit:'M8 3H3V8M16 3H21V8M21 16V21H16M3 16V21H8M8 9H16V15H8Z',
 shield:'M12 2 20 5V11Q20 18 12 22Q4 18 4 11V5ZM8.5 11 11 13.5 15.5 9',
 layers:'M2 7 12 2 22 7 12 12ZM2 12 12 17 22 12M2 17 12 22 22 17',
 reset:'M4 4V10H10M4 10A8 8 0 1 1 5 17',
 size:'M3 9V3H9M15 21H21V15M3 3 21 21M3 15V21H9M15 3H21V9',
 rotate:'M3 9 7 3 13 7M7 3C16 3 21 7 21 15M3 14 9 10 13 16 7 20Z',
 solid:'M4 3H17V16H4ZM8 20H21V7M5 10 11 4M9 16 17 8',
 pointer:'M4 3 20 11 13 13 10 20ZM14 14 20 20',
 clone:'M8 8H21V21H8ZM16 5V3H3V16H5M11 14.5H18M14.5 11V18',
 front:'M3 8H16V21H3ZM6 4H21V18M7 14 9.5 11.5 12 14M9.5 12V18',
 back:'M8 3H21V16H8ZM5 6H3V20H18M12 10 14.5 12.5 17 10M14.5 6V12',
 trash:'M3 6H21M9 6V3H15V6M6 6 7 21H17L18 6M10 10V17M14 10V17',
 check:'M4 12 10 18 21 6',x:'M5 5 19 19M5 19 19 5'
}
function icon(name){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" aria-hidden="true"><path d="'+paths[name]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i))

const yellow=getComputedStyle(document.documentElement).getPropertyValue('--ef-signal').trim()
const ink='#161616'
const smile=`<circle cx="50" cy="50" r="47" fill="${yellow}" stroke="${ink}" stroke-width="6"/>
<g transform="rotate(11 50 50)" stroke="${ink}" fill="none">
<path stroke-width="7" d="M25 27 42 44M42 27 25 44M58 27 75 44M75 27 58 44"/>
<path d="M22 57Q51 100 79 54M17 61 27 54M73 51 84 57" stroke-width="6"/></g>`
const pixels=Array.from({length:64},(_,n)=>'<rect x="'+(n%8*12.5)+'" y="'+(Math.floor(n/8)*12.5)+'" width="13" height="13" fill="hsl(0 0% '+(8+(n*2371%73))+'%)"/>').join('')
const stickers=[
 ['笑脸',100,100,smile],
 ['黑猫',100,91,`<path d="M4 8Q2 -2 12 2L34 16Q50 12 66 16L88 2Q98 -2 96 8L94 39Q113 89 50 90Q-13 89 6 39Z"/><path d="M16 43 39 46Q40 60 28 60T16 43M84 43 61 46Q60 60 72 60T84 43" fill="${yellow}"/><path d="M42 66 50 62 58 66" fill="none" stroke="white" stroke-width="4"/>`],
 ['像素爱心',100,90,`<path d="M10 30V15H20V5H40V15H60V5H80V15H95V45H85V55H75V65H65V75H55V85H45V75H35V65H25V55H15V45H5V15H10Z" fill="${yellow}" stroke="${ink}" stroke-width="9"/><path fill="white" d="M17 22H30V32H17Z"/>`],
 ['墨镜',140,44,'<path d="M0 0H140V14H132V30H124V38H116V44H88V38H80V30H74V17H66V30H60V38H52V44H24V38H16V30H8V14H0Z"/><path stroke="white" stroke-width="7" stroke-dasharray="7 4" d="M20 10 42 32M36 10 50 24M84 10 106 32M100 10 114 24"/>'],
 ['遮挡条',144,44,'<path d="M0 0H144V44H0Z"/>'],
 ['警戒带',144,44,`<rect width="144" height="44" fill="${yellow}"/><path d="M0 0H144V5H0ZM0 39H144V44H0Z"/><path stroke="${ink}" stroke-width="12" d="M-4 42 12 2M20 42 36 2M44 42 60 2M68 42 84 2M92 42 108 2M116 42 132 2M140 42 156 2"/>`],
 ['像素块',100,100,pixels],
 ['保密章',184,66,'<rect width="184" height="66"/><rect x="5" y="5" width="174" height="56" stroke="white" stroke-width="2"/><text x="92" y="46" text-anchor="middle" fill="white" font-size="35" font-weight="900" font-family="Arial" textLength="163" lengthAdjust="spacingAndGlyphs">CENSORED</text>'],
 ['小幽灵',92,100,`<path fill="white" stroke="${ink}" stroke-width="6" d="M4 93V45A42 42 0 0 1 88 45V93L67 80 46 96 25 80Z"/><ellipse cx="29" cy="43" rx="7" ry="11"/><ellipse cx="63" cy="43" rx="7" ry="11"/><ellipse cx="46" cy="62" rx="7" ry="8"/>`],
 ['注意',108,100,`<path d="M54 6 103 94H5Z" fill="${yellow}" stroke="${ink}" stroke-width="7" stroke-linejoin="round"/><path d="M47 35H61L59 65H49ZM48 71H60V83H48Z"/>`],
 ['省略号',104,90,'<path d="M0 0H104V72H46L19 90V72H0Z"/><path fill="white" d="M19 29H33V43H19ZM45 29H59V43H45ZM71 29H85V43H71Z"/>'],
 ['星星',100,100,`<path stroke="${ink}" stroke-width="6" fill="${yellow}" d="M50 7 64 34 94 38 72 60 78 91 50 76 22 91 28 60 6 38 36 34Z"/><path stroke="${ink}" stroke-width="6" d="M42 43V56M58 43V56"/>`]
]
function mountain(){
 const pines=Array.from({length:31},(_,i)=>{
   const h=8+Math.cos(i/6)*10+(i*71%17)
   return '<path transform="translate('+i*6+' 104) scale('+h/20+')" d="M0 -20 -5 -9 -3 -10 -8 0H8L3 -10 5 -9Z"/>'
 }).join('')
 return `<defs><pattern id="lines" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(34)"><rect width="1.4" height="3" fill="${ink}"/></pattern></defs>
 <rect width="180" height="104" fill="#e5e5e2"/><circle cx="113" cy="33" r="21" fill="white"/>
 <path d="M0 72 37 32 47 41 76 12 88 27 92 25 110 49 128 34 142 50 163 25 180 41V104H0Z" fill="white"/>
 <path d="M0 75 37 32 22 60 41 48 36 63 75 13 64 39 72 34 58 55 47 66 44 75 75 53 91 34 108 54 128 34 119 55 142 61 166 26 150 60 180 44V104H0Z" fill="url(#lines)"/>
 <path d="M0 76 25 54 19 68 35 63 45 54 40 66 73 29 67 45 76 37 54 66 88 39 90 45 79 58 94 50 109 56 131 44 118 62 155 48 180 33V104H0Z" fill="${ink}"/>
 <path d="M0 72 19 76 38 73 67 83 124 61 180 74V104H0Z" fill="#999"/>
 <path d="M0 80 55 91 76 86 89 86 146 67 180 74V104H0Z" fill="#555"/>
 <g fill="${ink}">${pines}</g>`
}
document.getElementById('hero').innerHTML=`<svg viewBox="0 0 328 206" fill="${ink}">
<g transform="rotate(-11 153 109)">
<path d="M58 35H260V172H58Z" fill="url(#lines)"/>
<rect x="50" y="27" width="202" height="138" fill="white" stroke="${ink}" stroke-width="4"/>
<svg x="61" y="38" width="180" height="104" viewBox="0 0 180 104">${mountain()}</svg>
<rect x="61" y="38" width="180" height="104" fill="none" stroke="${ink}" stroke-width="2"/>
</g>
<g transform="translate(178 77) scale(1.13)">
<circle cx="51" cy="53" r="53" stroke="${ink}" stroke-width="2"/><circle cx="50" cy="50" r="53" fill="white" stroke="${ink}" stroke-width="1.5"/>${smile}
</g>
<path d="M25 65 7 60M41 44 29 30M61 36 57 17M288 77 303 62M298 97 318 90" fill="none" stroke="var(--ef-ink)" stroke-width="4"/>
<path d="M272 10Q273 30 290 32Q273 34 272 53Q270 34 254 32Q270 30 272 10M34 131Q35 147 49 148Q35 149 34 165Q33 149 19 148Q33 147 34 131M305 32 309 39 316 43 309 47 305 54 301 47 294 43 301 39Z" fill="var(--ef-ink)"/>
</svg>`
