import { chromium } from 'playwright';
const base='http://localhost:5173';
const api='http://127.0.0.1:8788';
const req = async (url)=>{const r=await fetch(url); return await r.json();};
const movies=(await req(api+'/api/movies')).data||[];
const cinemas=((await req(api+'/api/cinemas')).data||[]).flatMap(x=>x.cinemas||[]);
const promos=(await req(api+'/api/promotions')).data||[];
const articles=(await req(api+'/api/articles')).data||[];
const routes=[
 ['/', 'home'], ['/phim-dang-chieu','showing'], ['/phim-sap-chieu','coming'],
 [`/dat-ve/${movies[0]?.slug||'david'}`,'movie'], ['/rap-gia-ve','cinemas'], [`/rap-gia-ve/${cinemas[0]?.slug||'galaxy-aeon-ha-dong'}`,'cinema-detail'], ['/rap-gia-ve/premium-hall','premium'], ['/khuyen-mai','promos'], [`/khuyen-mai/${promos[0]?.slug||''}`,'promo-detail'], ['/binh-luan-phim','reviews'], [`/binh-luan-phim/${articles[0]?.slug||''}`,'article-detail'], ['/u22','u22'], ['/hoi-dap','faq'], ['/booking','booking'], ['/tai-khoan','member'], ['/admin','admin']
];
const viewports=[{w:1920,h:1080,t:false},{w:1440,h:900,t:false},{w:1280,h:800,t:false},{w:1024,h:768,t:false},{w:768,h:1024,t:true},{w:390,h:844,t:true},{w:360,h:800,t:true}];
const browser=await chromium.launch({headless:true});
const out={routes:[], viewportOverflow:[], errors:[]};
for (const vp of viewports){
 const ctx=await browser.newContext({viewport:{width:vp.w,height:vp.h}, hasTouch:vp.t, isMobile:vp.t});
 const page=await ctx.newPage();
 for (const [path,name] of routes){
  const consoleErrors=[]; const failed=[]; const responses=[];
  page.on('console',m=>{if(m.type()==='error') consoleErrors.push(m.text())});
  page.on('requestfailed',r=>failed.push({url:r.url(),failure:r.failure()?.errorText}));
  page.on('response',r=>{if(r.status()>=400) responses.push({url:r.url(),status:r.status()})});
  await page.addInitScript(()=>{window.__cls=0; new PerformanceObserver(list=>{for(const e of list.getEntries()){if(!e.hadRecentInput) window.__cls+=(e.value||0)}}).observe({type:'layout-shift', buffered:true}); window.__lcp=0; try{new PerformanceObserver(list=>{const es=list.getEntries(); if(es.length) window.__lcp=es[es.length-1].startTime}).observe({type:'largest-contentful-paint', buffered:true})}catch{}});
  const t0=performance.now(); let status=null;
  try { const resp=await page.goto(base+path,{waitUntil:'domcontentloaded',timeout:30000}); status=resp?.status()??null; await page.waitForTimeout(1200); }
  catch(e){out.errors.push({vp,name,path,error:String(e)});}
  const info=await page.evaluate(()=>{
   const nav=performance.getEntriesByType('navigation')[0]; const paints=performance.getEntriesByType('paint');
   const imgs=[...document.images].map(i=>({src:i.currentSrc||i.src,complete:i.complete,naturalWidth:i.naturalWidth,naturalHeight:i.naturalHeight,loading:i.loading,fetchpriority:i.getAttribute('fetchpriority'),ratio:getComputedStyle(i).aspectRatio,bytes:null}));
   return {title:document.title,scrollWidth:document.documentElement.scrollWidth,innerWidth:innerWidth,imgs,cls:window.__cls||0,lcp:window.__lcp||0,nav:nav?{ttfb:nav.responseStart-nav.requestStart,dom:nav.domContentLoadedEventEnd-nav.startTime,load:nav.loadEventEnd-nav.startTime,transfer:nav.transferSize,encoded:nav.encodedBodySize}:null,fcp:paints.find(x=>x.name==='first-contentful-paint')?.startTime||null};
  });
  out.routes.push({vp:`${vp.w}x${vp.h}`,name,path,status,...info,consoleErrors,failed,responses});
  page.removeAllListeners('console'); page.removeAllListeners('requestfailed'); page.removeAllListeners('response');
 }
 await ctx.close();
}
await browser.close();
console.log(JSON.stringify(out));
