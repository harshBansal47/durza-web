// usage: node shoot.js slug[,slug...] [width] [maxHeight]
const fs=require('fs'),path=require('path');
const chromium=require('@sparticuz/chromium'),puppeteer=require('puppeteer-core');
const R='/home/claude/durza-web/node_modules';
const nr=fs.readFileSync(R+'/@fontsource-variable/newsreader/index.css','utf8').replace(/url\(\.\/files\//g,`url(file://${R}/@fontsource-variable/newsreader/files/`);
const nri=fs.existsSync(R+'/@fontsource-variable/newsreader/standard-italic.css')?fs.readFileSync(R+'/@fontsource-variable/newsreader/standard-italic.css','utf8').replace(/url\(\.\/files\//g,`url(file://${R}/@fontsource-variable/newsreader/files/`):'';
const G=R+'/geist/dist/fonts/geist-sans/Geist-Variable.woff2', GM=R+'/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2';
const css=fs.readFileSync('/tmp/preview.css','utf8');
const fonts=`${nr}\n${nri}\n@font-face{font-family:"Geist";src:url(file://${G}) format("woff2");font-weight:100 900}\n@font-face{font-family:"GeistMono";src:url(file://${GM}) format("woff2");font-weight:100 900}\n:root{--font-geist-sans:"Geist";--font-geist-mono:"GeistMono"}`;
(async()=>{
  const slugs=process.argv[2].split(','),w=+process.argv[3]||1280,maxH=+process.argv[4]||0,y0=+process.argv[5]||0;
  const b=await puppeteer.launch({args:[...chromium.args,'--no-sandbox','--allow-file-access-from-files'],executablePath:await chromium.executablePath(),headless:true});
  fs.mkdirSync('/tmp/shots',{recursive:true});
  for(const s of slugs){
    const body=fs.readFileSync(`/tmp/preview/${s}.html`,'utf8').replace(/(src|srcset)="\/(?!\/)/g,'$1="file:///home/claude/durza-web/public/');
    const html=`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${fonts}</style><style>${css}</style></head><body class="bg-paper text-ink antialiased"><main>${body}</main></body></html>`;
    const f=`/tmp/shots/${s}.html`;fs.writeFileSync(f,html);
    const p=await b.newPage();await p.setViewport({width:w,height:900,deviceScaleFactor:1});
    await p.goto('file://'+f,{waitUntil:'networkidle0'}).catch(()=>{});
    await p.evaluate(()=>document.fonts.ready);
    const out=`/tmp/shots/${s}-${w}${y0?'-y'+y0:''}.png`;
    await p.screenshot({path:out,fullPage:!maxH,...(maxH?{clip:{x:0,y:y0,width:w,height:maxH}}:{})});
    console.log(out);await p.close();
  }
  await b.close();
})().catch(e=>{console.error('FAIL',e.message.slice(0,300));process.exit(1)});
