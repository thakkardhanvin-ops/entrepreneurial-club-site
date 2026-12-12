const $=s=>document.querySelector(s);
export function session(){
 const disposers=new Set(),active=new Set(),scheduled=new Set(),delays=new Set();
 let dead=false;
 function cleanup(fn){disposers.add(fn);return ()=>disposers.delete(fn)}
 function on(el,type,fn,opts){el.addEventListener(type,fn,opts);cleanup(()=>el.removeEventListener(type,fn,opts))}
 function frame(fn){
   if(dead)return;
   const id=requestAnimationFrame(t=>{scheduled.delete(id);if(!dead)fn(t)});
   scheduled.add(id);return id
 }
 function later(fn,ms){
   if(dead)return;
   const id=setTimeout(()=>{delays.delete(id);if(!dead)fn()},ms);delays.add(id);return id
 }
 function animate(el,k,opts){
   const a=el.animate(k,opts);
   active.add(a);
   const drop=()=>active.delete(a);
   // Dispose even filled animations after their temporary SVGs have gone away.
   if(active.size>80)for(const item of active){
     if(item.playState==='finished'&&!item.effect?.target?.isConnected)active.delete(item)
   }
   a.addEventListener('cancel',drop,{once:true});
   a.addEventListener('remove',drop,{once:true});
   if(!['both','forwards'].includes(opts?.fill))a.addEventListener('finish',drop,{once:true});
   return a
 }
 function dispose(){
   if(dead)return;
   dead=true;scheduled.forEach(cancelAnimationFrame);delays.forEach(clearTimeout);
   active.forEach(a=>a.cancel());
   for(const fn of [...disposers].reverse())fn()
 }
 const hero=$('.hero'),plane=$('.launch'),landscape=$('.landscape'),svg=landscape?.querySelector('svg');
 return {hero,plane,landscape,svg,animate,on,frame,later,cleanup,dispose};
}

// Fold & Fly for the public pages and the two sign-in desks. Only decorate
// visible content, leaving the site's normal links and forms in control.
const ease='cubic-bezier(.17,.72,.19,1)';
const timing=(duration,delay=0)=>({duration,delay,easing:ease,fill:'backwards'});
function headlines({animate,hero,cleanup}){
  const posts=$('#blog-articles');
  function title(el) {
    if (!el || el.getBoundingClientRect().bottom<=0) return;
    if (!hero) {
      animate(el,[
        {opacity:0,transform:'perspective(650px) rotateX(-85deg) translateY(26%)',transformOrigin:'50% 100%'},
        {opacity:1,transform:'perspective(650px) rotateX(7deg)',transformOrigin:'50% 100%',offset:.72},
        {opacity:1,transform:'none',transformOrigin:'50% 100%'}
      ],timing(770,85));
      return;
    }
    const marker=$('.club');
    if(marker)animate(marker,[{clipPath:'inset(-15% 102% -20% -5%)'},{clipPath:'inset(-15% -5% -20% -5%)'}],timing(470));
    [...el.children].forEach((line,index)=>{
      const text=line.textContent;
      const words=text.split(/(\s+)/).map((word,i)=>{
        if(!word.trim())return word;
        const span=document.createElement('span');
        span.textContent=word;span.style.display='inline-block';
        animate(span,[
          {opacity:0,transform:'translateY(35%) scale(.82,.62) rotate(-4deg)'},
          {opacity:1,transform:'translateY(-10%) scale(.96,1.13)',offset:.62},
          {transform:'translateY(4%) scale(1.05,.93)',offset:.82},{transform:'none'}
        ],{...timing(640,110*index+85+i*39),easing:'cubic-bezier(.2,.54,.34,1)'});
        return span;
      });
      line.replaceChildren(...words);
      cleanup(()=>{line.textContent=text});
    });
  }
  if(posts&&new URLSearchParams(location.search).has('post')){
    const heading=$('.blog-article h1');
    if(heading)title(heading);
    else{
      const watcher=new MutationObserver(()=>{
        const heading=$('.blog-article h1');
        if(heading){watcher.disconnect();title(heading)}
      });
      watcher.observe(posts,{childList:true});
      cleanup(()=>watcher.disconnect());
    }
  }else title($('main h1'));
  for(const el of document.querySelectorAll('.hero .intro,.hero .actions,.hero .grades,.blog-masthead p,.brief-deck,.article-lead,.login-intro p')){
    animate(el,[{translate:'0 9px',opacity:.25},{translate:'0 0',opacity:1}],timing(520,hero?320:140));
  }
  const mark=$('.blog-masthead img,.mast-art,.login-intro img,.desk-intro img,.lost img');
  if(mark)animate(mark,[{transform:'perspective(800px) rotateY(-90deg)'},{transform:'none'}],timing(830,320));
}

function scrolling({animate,cleanup}){
  const main=$('main');
  if(!main || !('IntersectionObserver' in window))return;
  const query='.notice,.project-heading h2,.project-print,.project-body,.story img,.story-copy>p,.story-copy blockquote,.member-group h3,.member-card,.milestones img,.achievement-items>li,.contact,.resource-list li,.brief-card,.mast-art,.writing-note,.blog-card,.blog-article>p,.article-end,.blog-masthead img,.login-intro img,.work-row,.queue-section,.lost img,.desk-intro img,.project-inside[open] figure,.people h2,.resources h2,.milestones h2';
  const seen=new WeakSet();
  const observer=new IntersectionObserver(entries=>{
    let count=0;
    for(const {target:el,isIntersecting} of entries)if(isIntersecting){
      observer.unobserve(el);
      const delay=Math.min(count++,5)*53;
      if(el.matches('img,.project-print,.writing-note,.contact'))animate(el,[
        {opacity:.1,translate:'-2% 26px',rotate:'-6deg',scale:'.88'},
        {opacity:1,translate:'0 -4px',rotate:'1deg',scale:'1.01',offset:.78},
        {opacity:1,translate:'0 0',rotate:'0deg',scale:'1'}
      ],timing(780,delay));
      else animate(el,[
        {opacity:.2,transform:'perspective(950px) rotateX(-19deg) translateY(23px)',transformOrigin:'50% 100%'},
        {opacity:1,transform:'none'}
      ],timing(630,delay));
    }
  },{rootMargin:'0px 0px -2% 0px'});
  function track(el){
    if(!seen.has(el)){seen.add(el);observer.observe(el)}
  }
  function scan(node){
    if(node.nodeType!==1)return;
    if(node.matches(query))track(node);
    node.querySelectorAll(query).forEach(track);
  }
  scan(main);
  const incoming=new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(scan)));
  incoming.observe(main,{subtree:true,childList:true});
  cleanup(()=>{observer.disconnect();incoming.disconnect()});
}

function interactions({animate,cleanup,on}){
  const open=el=>el&&animate(el,[
    {transform:'perspective(1300px) rotateX(-27deg) translateY(45px)',opacity:.15,transformOrigin:'50% 100%'},
    {transform:'none',opacity:1}
  ],timing(410));
  const watch=new MutationObserver(records=>{
    for(const {target} of records){
      if(target.matches('dialog[open]'))open(target);
      if(target.matches('details[open]'))[...target.children].slice(1,4).forEach((el,i)=>{
        animate(el,[{opacity:.3,translate:'0 -9px'},{opacity:1,translate:'0 0'}],timing(340,i*45))
      });
    }
  });
  document.querySelectorAll('dialog,details').forEach(el=>watch.observe(el,{attributes:true,attributeFilter:['open']}));
  cleanup(()=>watch.disconnect());
  on(document,'click',event=>{
    const el=event.target.closest('a,button,summary');
    if(!el||el.closest('.log,.launch,.zoom'))return;
    if(el.matches('.menu[aria-expanded=true]'))open($('#nav'));
    if(el.matches('.writing-note button'))open($('.writing-note .prompt'));
    animate(el,[{scale:'1'},{scale:'.95'},{scale:'1'}],timing(290));
  });
  function accent(event){
    const el=event.target.closest('.member-card,.brief-card,.notice button,.actions a,.resource-list a,.blog-post-button,.brand');
    if(!el||(event.relatedTarget instanceof Node&&el.contains(event.relatedTarget)))return;
    animate(el.querySelector('.member-photo,.brief-card-title')||el,[{translate:'0 0'},{translate:'0 -5px'},{translate:'0 0'}],timing(550));
  }
  on(document,'pointerover',accent);
  on(document,'focusin',accent);
}

function turnPage({animate,cleanup,later}){
  // Navigation is never delayed, and fragment links keep their scroll position.
  if(location.hash || !(window.navigation?.activation?.from?.url || document.referrer))return;
  const cover=document.createElement('div');
  cover.setAttribute('aria-hidden','true');
  cover.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:19;overflow:hidden';
  document.body.append(cover);
  const remove=()=>cover.remove();
  cleanup(remove);later(remove,610);
  for(const [i,colour] of ['#ffbe1f','#021a46'].entries()){
    const page=document.createElement('div');
    page.style.cssText='position:absolute;inset:0;transform-origin:0% 50%;background:'+colour;
    cover.append(page);
    animate(page,[{transform:'perspective(1100px) rotateY(0deg)'},{transform:'perspective(1100px) rotateY(95deg)'}],
      {duration:475,delay:i?0:78,easing:'cubic-bezier(.48,0,.21,1)',fill:'both'});
  }
}

export function start(decorate){
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  let current;
  function render(initial=false){
    current?.dispose();
    const ctx=current=session();
    const quiet=preference.matches||!Element.prototype.animate;
    document.querySelector('#signed-early')?.setAttribute('data-ready','true');
    decorate?.(ctx,quiet);
    if(quiet)return;
    headlines(ctx);scrolling(ctx);interactions(ctx);
    if(initial)turnPage(ctx);
  }
  preference.addEventListener('change',()=>render());
  window.addEventListener('pagehide',()=>{current?.dispose();current=null});
  window.addEventListener('pageshow',event=>{if(event.persisted)render()});
  const ready=()=>document.fonts.ready.then(()=>{if(!current)render(true)});
  if(document.readyState==='loading'||($('.hero')&&!$('.landscape svg')))document.addEventListener('DOMContentLoaded',ready,{once:true});
  else ready();
}
