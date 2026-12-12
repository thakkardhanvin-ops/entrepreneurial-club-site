// The plane moves from the print into a page marker. Scrolling always stays native.
export default function log({hero,svg,plane,animate,on,cleanup,frame}){
 const stops=[['top','Home'],['upcoming','Pitch practice'],['projects','Projects'],['story','Our Story'],['members','Members'],['achievements','Achievements'],['resources','Resources']];
 const strip=document.createElement('div');
 strip.className='log';
 strip.innerHTML=`<style>
 .log{position:fixed;left:clamp(12px,2vw,34px);bottom:16px;z-index:8}
 .log .pass{height:52px;display:flex;align-items:center;background:#021a46;color:#fff8ed;box-shadow:0 5px 28px #04183935;border:1px solid #ffedbd9c;border-radius:28px;gap:9px;font-size:14px;line-height:1.2;font-weight:600;padding:5px 18px 5px 5px}
 .log .pass:hover{background:#113267}
 .pass .dial{width:40px;height:40px}
 .log .pass small{display:block;font-size:10px;color:#ffd566;font-weight:700;letter-spacing:.11em;text-align:left}
 .log nav{position:absolute;bottom:62px;left:0;width:235px;padding:12px 18px 14px;background:#fffbf2;border:1px solid #daba84;border-radius:13px;box-shadow:0 10px 36px #071c3d33}
 .log nav a{display:flex;align-items:center;gap:12px;text-decoration:none;min-height:40px;border-bottom:1px dashed #b2ab9a;font-size:16px}
 .log nav a:last-child{border:0}.log nav a:is(:hover,:focus-visible,[aria-current]){font-weight:750;color:#744600}
 .log nav span{color:#6a5a40;font-size:13px}.log nav [aria-current]::after{content:'✦';color:#9f6600;margin-left:auto}
 .log nav{max-height:calc(100vh - 108px);max-height:calc(100dvh - 108px);overflow:auto}
 @media(max-width:60.99rem){
 .log{left:max(10px,env(safe-area-inset-left));bottom:calc(14px + env(safe-area-inset-bottom))}
 .log .pass{height:46px;gap:7px;padding:4px 14px 4px 5px;font-size:13px}
 .log .dial{width:34px;height:34px}
 .log .pass small{font-size:9px}
 .log nav{bottom:54px;max-height:calc(100vh - 162px);max-height:calc(100dvh - 162px - env(safe-area-inset-bottom))}
 .site-header.opened~.log{visibility:hidden}
 .site-footer .footer-bottom{padding-bottom:calc(76px + env(safe-area-inset-bottom))}
 }
 html:has(.log:not([hidden])){scroll-padding-bottom:calc(76px + env(safe-area-inset-bottom))}
 .log .pass span{text-align:left;white-space:nowrap}
 </style><button class="pass" aria-label="Open route map" aria-expanded="false"><svg class="dial" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="none" stroke="#54698b" stroke-width="2"/><circle class="distance" cx="24" cy="24" r="20" pathLength="100" fill="none" stroke="#ffbd24" stroke-width="3" stroke-linecap="round" stroke-dasharray="100" transform="rotate(-90 24 24)"/><path fill="#ffc128" d="M9 20 38 11 29 35 22 27 34 15 18 25Z"/></svg><span><small></small><b></b></span></button>
 <nav hidden aria-label="Flight log">${stops.map(([id,label],i)=>`<a href="#${id}"><span>0${i+1}</span>${label}</a>`).join('')}</nav>`;
 document.body.append(strip);
 const link=strip.querySelector('.pass'),nav=strip.querySelector('nav'),all=[...nav.querySelectorAll('a')];
 const describe=()=>link.setAttribute('aria-label',(nav.hidden?'Open':'Close')+' route map, stop '+(active+1)+' of '+stops.length+', '+stops[active][1]);
 const expand=open=>{
  if(nav.hidden===!open)return;
  link.setAttribute('aria-expanded',String(open));
  nav.hidden=!open;
  describe();
  if(open)animate(nav,[{opacity:0,transform:'translateY(16px) scale(.94)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'})
 };
 on(link,'click',()=>expand(nav.hidden));on(document,'click',e=>{if(!link.contains(e.target))expand(false)});
 on(document,'keydown',e=>{if(e.key==='Escape'&&!nav.hidden){e.stopPropagation();expand(false);link.focus()}});
 const regions=stops.map(([id])=>document.getElementById(id));
 const trail=svg.querySelector('[stroke-dasharray="11 12"]');
 const layers=[...svg.querySelectorAll('path[filter]')].filter(p=>!p.hasAttribute('transform')).slice(0,3);
 const style=el=>el.getAttribute('style');
 const saved=[plane,trail,svg,...layers].map(n=>[n,style(n)]);
 let active=-1,visible,raf=false;
 const clamp=t=>Math.min(1,Math.max(0,t));
 function update(){
  raf=false;
  const r=hero.getBoundingClientRect(), y=scrollY;
  // On a short screen, let the visitor reach the aircraft before it takes off.
  const start=Math.max(-.6*r.height, Math.min(.09*r.height,innerHeight-r.height+plane.offsetHeight*.4));
  const t=clamp((-r.top+start)/Math.max(1,.74*r.height+start));
  const s=t*t*(3-2*t);
  // Keep the entry flight's transform and the signature's SVG coordinates intact.
  plane.style.translate=s?`${s*63}% ${s*118}%`:'';
  plane.style.rotate=s?`${16*Math.sin(s*6.28)+s*32}deg`:'';
  plane.style.scale=s?String(1-.89*s):'';
  const cue=hero.querySelector('[data-pen-cue]');
  if(cue)cue.style.opacity=String(1-clamp(s*6));
  plane.style.opacity=String(1-clamp((t-.69)/.23));
  trail.style.strokeDashoffset=''+Math.round(-s*120);
  layers.forEach((layer,i)=>layer.style.transform=`translate(${-s*[64,41,20][i]}px,0)`);
  const show=t>.68;
  if(visible!==show){
   visible=show;strip.hidden=!show;
   if(show)animate(link,[{transform:'translateY(26px) scale(.65)',opacity:0},{transform:'none',opacity:1}],{duration:400,easing:'cubic-bezier(.21,.9,.3,1.25)'});
   else expand(false)
  }
  if(!show)return;
  const progress=clamp(y/Math.max(1,document.documentElement.scrollHeight-innerHeight));
  strip.querySelector('.distance').style.strokeDashoffset=100-progress*100;
  let i=regions.length-1;
  if(progress<=.996)while(i>0 && regions[i].getBoundingClientRect().top>innerHeight*.4)i--;
  if(i>=0&&i!==active){
   active=i;const label=link.querySelector('b');label.textContent=stops[i][1];
   link.querySelector('small').textContent=`STOP 0${i+1} / 07`;
   describe();
   all.forEach((a,k)=>k===i?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
   animate(label.parentElement,[{opacity:.2,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:230})
  }
 }
 const redraw=()=>{if(!raf){raf=true;frame(update)}};
 update();on(window,'resize',redraw);on(window,'scroll',redraw,{passive:true});
 cleanup(()=>{strip.remove();for(const [el,v] of saved)v===null?el.removeAttribute('style'):el.setAttribute('style',v)});
 return {update};
}
