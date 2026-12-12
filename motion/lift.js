// A loose corner lifts, then a miniature of the homepage plane clears the print.
// The containing links, captions and zoom buttons keep their original bounds.
const targets = [
  '.project-print', '.project-gallery .zoom', '#gallery figure img',
  '.story img', '.milestones img', '.mast-art', '.blog-card',
  '.blog-article figure img', '.brief-card', '.lost img'
].join(',');
const ns='http://www.w3.org/2000/svg';
const ease='cubic-bezier(.2,.7,.25,1)';
function node(parent,tag,attrs){
  const el=document.createElementNS(ns,tag);
  for(const [name,value] of Object.entries(attrs))el.setAttribute(name,value);
  parent.append(el);
  return el;
}

// Build only while a picture is active. The route and the dart use the same
// curve. No remote assets, HTML strings, style elements or running frame loop.
function takeoff(target,animate){
  const width=target.offsetWidth, height=target.offsetHeight;
  if(width<80 || height<48)return;
  const size=Math.min(192,width*.55,height*1.32);
  const host=target.offsetParent || document.body;
  const arc=node(host,'svg',{
    viewBox:'0 0 220 110',width:size,height:size/2,
    'aria-hidden':'true',focusable:'false','pointer-events':'none','data-lift':''
  });
  Object.assign(arc.style,{
    position:'absolute',zIndex:'3',pointerEvents:'none',margin:'0',
    width:size+'px',height:size/2+'px',maxWidth:'none',
    left:(target.offsetLeft+width-size-6)+'px',top:(target.offsetTop-6)+'px',
    filter:'drop-shadow(0 1px 1px #31250566)'
  });
  const point=t=>[10+183*t,79+15*Math.sin(t*5.1)-40*t-9*t*t];
  for(let i=0;i<11;i++){
    const t=i/12;
    const dash=node(arc,'path',{
      d:'M'+point(t)+' L'+point(t+.033),stroke:'#ffbc1a',
      'stroke-width':3,'stroke-linecap':'round',opacity:0
    });
    animate(dash,[{opacity:0},{opacity:1,offset:.2},{opacity:1,offset:.54},{opacity:0}],
      {duration:355,delay:142+t*525});
  }
  const dart=node(arc,'g',{opacity:0});
  const cut=node(dart,'g',{transform:'scale(.101) translate(-220 -140)'});
  node(cut,'path',{d:'M6 40 433 7 267 258 184 151 132 269 118 129Z',fill:'#011436',stroke:'#fff9ea','stroke-width':20,'stroke-linejoin':'round'});
  node(cut,'path',{d:'M6 40 433 7 118 129Z',fill:'#214574'});
  node(cut,'path',{d:'M433 7 132 269 184 151Z',fill:'#ffbc1a'});
  node(cut,'path',{d:'M433 7 157 137 267 258Z',fill:'#082d5c'});
  const flight=Array.from({length:25},(_,i)=>{
    const t=i/24,[x,y]=point(t);
    const angle=23+Math.atan2(76.5*Math.cos(t*5.1)-40-18*t,183)*180/Math.PI;
    const size=Math.min(1,.33+4*t,.5+3*(1-t));
    return {transform:'translate('+x+'px,'+y+'px) rotate('+angle+'deg) scale('+size+')',
      opacity:Math.min(1,t*9,(1-t)*7)};
  });
  animate(dart,flight,{duration:550,delay:92,easing:'cubic-bezier(.38,.06,.61,1)'});
  return arc;
}

export default function lift({on,animate,cleanup}){
  let active,hover,pressed,lastEntry;
  function stop(settle=true){
    if(!active)return;
    const {picture,animations,arc,restore}=active;
    active=null;
    // Carry the current pose across early exits, including a quick swipe.
    const pose=settle && picture.isConnected && animations[0].playState==='running'
      ?getComputedStyle(picture).transform:null;
    for(const a of animations)a.cancel();
    restore();
    arc?.remove();
    if(pose && pose!=='none')animate(picture,[{transform:pose},{}],{duration:180,easing:ease});
  }
  function show(host){
    if(!host || active?.host===host)return;
    const picture=host.matches('img') ? host :
      host.querySelector('.brief-visual,.is-current img') || host.querySelector('img');
    if(!picture || !picture.offsetWidth)return;
    stop();
    // Only the original button receives taps, even at the raised top edge.
    const zoom=picture.closest('.zoom');
    const pointer=picture.style.pointerEvents;
    if(zoom)picture.style.pointerEvents='none';
    const restore=()=>{if(zoom)picture.style.pointerEvents=pointer};
    const animations=[];
    const start=(...args)=>{
      const a=animate(...args);
      animations.push(a);
      return a;
    };
    const amount=Math.min(11,picture.offsetWidth*.024);
    const pose=n=>'perspective(1050px) translate3d('+(n*amount*.2)+'px,'+(-n*amount)+'px,0) rotateX('+(2.7*n)+'deg) rotateY('+(1.8*n)+'deg) rotateZ('+(-1.15*n)+'deg)';
    const sheet=start(picture,[
      {transform:pose(0),easing:'ease-out'},
      {transform:pose(-.12),offset:.11,easing:ease},
      {transform:pose(1),offset:.43,easing:'ease-in-out'},
      {transform:pose(.18),offset:.81,easing:'ease-out'},
      {transform:pose(0)}
    ],{duration:975,composite:'add'});
    const arc=takeoff(picture,start);
    active={host,picture,animations,arc,restore};
    sheet.addEventListener('finish',()=>{
      if(active?.animations===animations){arc?.remove();restore();active=null}
    },{once:true});
  }
  const find=e=>e.target.closest?.(targets);
  // Delegation includes gallery changes and photos loaded by News and Blog.
  on(document,'pointerover',e=>{
    if(e.pointerType==='touch')return;
    const host=find(e);
    if(!host || hover===host)return;
    hover=host;
    // A tilted illustration can cross a stationary pointer. Its return to
    // rest must not trigger a second takeoff.
    if(lastEntry?.host===host && lastEntry.x===e.clientX && lastEntry.y===e.clientY &&
      e.timeStamp-lastEntry.time<1000)return;
    lastEntry={host,x:e.clientX,y:e.clientY,time:e.timeStamp};
    show(host);
  });
  on(document,'pointerout',e=>{
    if(!hover || e.pointerType==='touch' ||
      (e.relatedTarget instanceof Node && hover.contains(e.relatedTarget)))return;
    if(hover===active?.host)stop();
    hover=null;
  });
  on(document,'focusin',e=>{if(e.target.matches(':focus-visible'))show(find(e))});
  on(document,'focusout',e=>{
    if(active?.host===find(e) && !active.host.contains(e.relatedTarget))stop();
  });
  on(document,'pointerdown',e=>{
    if(e.pointerType!=='touch' || !e.isPrimary)return;
    pressed=find(e);
    show(pressed);
  },{passive:true});
  on(document,'pointercancel',()=>{
    if(pressed && active?.host===pressed)stop();
    pressed=null;
  },{passive:true});
  on(document,'pointerup',()=>{pressed=null},{passive:true});
  const gallery=document.getElementById('gallery');
  if(gallery){
    // The tap opens the full photo immediately. Continue the gesture there.
    const photo=gallery.querySelector('figure img');
    on(photo,'load',()=>{if(gallery.open)show(photo)});
    on(gallery,'close',()=>{if(active?.host===photo)stop(false)});
  }
  on(window,'resize',()=>stop(false));
  cleanup(()=>stop(false));
}
