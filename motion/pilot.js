// Signed Flight approaches the skyline in plane widths, centred on the resting point.
export default function pilot({hero, plane, svg, animate, cleanup, frame, later, onLand}) {
  const ns = 'http://www.w3.org/2000/svg';
  const gold = '#feba19', navy = '#021a46', cream = '#fffaf2';
  const wing = plane.querySelector('svg');
  const dotted = svg.querySelector('path[stroke-dasharray="11 12"]');
  const birds = [...svg.querySelectorAll('path[fill="#021a46"][transform]')];
  const saved = [plane, wing, dotted].map(el => [el, el.getAttribute('style')]);
  Object.assign(plane.style, {cursor:'pointer', userSelect:'none', touchAction:'manipulation'});
  Object.assign(wing.style, {pointerEvents:'none', transition:'none', transform:'none'});
  dotted.style.transition = 'opacity 300ms ease';

  function make(parent, tag, attrs) {
    const el = document.createElementNS(ns, tag);
    for (const [key,value] of Object.entries(attrs)) el.setAttribute(key, value);
    if (parent) parent.append(el);
    return el;
  }
  const overlay = make(null, 'svg', {'aria-hidden':true, viewBox:'-100 -75 200 150'});
  overlay.style.cssText = 'position:absolute;overflow:visible;pointer-events:none;max-width:none;transform:translate(-50%,-50%);z-index:-1';
  plane.before(overlay);
  const ribbon = make(overlay,'path',{fill:navy});
  const thread = make(overlay,'path',{fill:gold});
  const trace = make(overlay,'path',{fill:'none',stroke:cream,'stroke-linecap':'round','stroke-width':.65});
  const star = 'M0 -6Q.7 -.8 5.8 0Q.7 .8 0 6Q-.7 .8 -5.8 0Q-.7 -.8 0 -6Z';
  let width;
  function measure() {
    width = plane.offsetWidth || 1;
    Object.assign(overlay.style, {
      width:width*2+'px', height:width*1.5+'px',
      left:plane.offsetLeft + width/2+'px', top:plane.offsetTop + plane.offsetHeight/2+'px'
    });
  }
  measure();
  const observer = window.ResizeObserver ? new ResizeObserver(measure) : null;
  observer?.observe(hero);
  observer?.observe(plane);
  cleanup(() => {
    observer?.disconnect();
    overlay.remove();
    for (const [el,style] of saved) {
      if (style == null) el.removeAttribute('style');
      else el.setAttribute('style',style);
    }
  });

  const clamp = (v,low,high) => Math.min(high,Math.max(low,v));
  const point = (x,y) => x.toFixed(2)+' '+y.toFixed(2);
  function pose(x,y,angle,scale=1,bank=1) {
    // The nose of the source illustration is 32 degrees above the horizontal.
    const tx=(x*width/100).toFixed(2), ty=(y*width/100).toFixed(2);
    plane.style.transform = 'translate3d('+tx+'px,'+ty+'px,0) rotate('+angle+'deg) scale('+scale+','+scale*bank+') rotate(32deg)';
  }
  function arrival() {
    const glint=make(overlay,'g',{transform:'translate(49 -37)'});
    const flare=make(glint,'path',{d:star,fill:gold});
    animate(flare,[{transform:'scale(.05) rotate(-48deg)',opacity:0},
      {offset:.42,transform:'scale(1.16) rotate(-7deg)',opacity:1},
      {transform:'scale(.18) rotate(12deg)',opacity:0}],{duration:520,fill:'forwards'});
    later(()=>glint.remove(),560);
  }
  // Cubic Hermite segments keep velocity continuous across the bank and return.
  // Keys contain time, position, tangent in units per flight, and apparent wingspan.
  function sample(keys,t) {
    const i = Math.max(1,keys.findIndex(key=>key[0]>=t));
    const a=keys[i-1], b=keys[i], dt=b[0]-a[0];
    const u=clamp((t-a[0])/dt,0,1), v=1-u;
    const h=u*u*(3-2*u);
    const axis=j=>a[j]+(b[j]-a[j])*h+dt*v*u*(a[j+2]*v-b[j+2]*u);
    const speed=j=>6*u*v*(b[j]-a[j])/dt+v*(1-3*u)*a[j+2]+u*(3*u-2)*b[j+2];
    const angle=Math.atan2(speed(2),speed(1));
    return {x:axis(1),y:axis(2),angle:angle*180/Math.PI,scale:a[5]+(b[5]-a[5])*h,
      bank:1-.46*Math.sin(angle)**2 * Math.sin(t*Math.PI)};
  }
  const approach = [
    [0,-103,68,110,-116,.045],
    [.25,-60,35,180,-60,.13],
    [.51,-22,-4,-146,-152,.24],
    [.65,-56,1,-113,192,.33],
    [.78,-50,22,224,62,.48],
    [1,0,0,38,-29.68,1]
  ];
  // The wake is a tapered strip built from the last fraction of the route.
  function wake(keys,t) {
    const start=Math.max(0,t-.29),end=Math.min(1,t);
    let left='',right='',inner='',outer='',glint='';
    for(let i=0;i<=28;i++) {
      const f=i/28;
      const {x,y,angle}=sample(keys,start+(end-start)*f);
      const theta=angle*Math.PI/180, dx=-Math.sin(theta),dy=Math.cos(theta);
      const w=(end-start)*6.9*f;
      const edge=n=>point(x+dx*w*n,y+dy*w*n);
      left+='L'+edge(-1); right='L'+edge(1)+right;
      inner+='L'+edge(-.43); outer='L'+edge(.84)+outer;
      glint+='L'+point(x-dx*4.3*f,y-dy*4.3*f);
    }
    ribbon.setAttribute('d','M'+left.slice(1)+right+'Z');
    thread.setAttribute('d','M'+inner.slice(1)+outer+'Z');
    trace.setAttribute('d','M'+glint.slice(1));
  }
  const start=performance.now();
  let settled=false, glint=false;
  dotted.style.opacity=0;
  function tick(now=performance.now()) {
    const t=Math.max((now-start)/1350,0);
    if (t>=1.29) return onLand();
    if (t<1) {
      const p=sample(approach,t);
      pose(p.x,p.y,p.angle,p.scale,p.bank);
    } else {
      const phase=(t-1)*22;
      const spring=3.5*Math.exp(-phase*.68)*Math.sin(phase);
      pose(spring,-spring*.78,-38+spring*1.64,1+spring*.018);
    }
    wake(approach,t);
    if (!settled && t>=.86) {
      settled=true;
      dotted.style.opacity='';
      for(const [i,bird] of birds.entries()) {
        animate(bird,[{translate:'0 0'},{translate:'7px -15px'},{translate:'0 0'}],{duration:550,delay:i*48,easing:'ease-in-out'});
      }
    }
    if (!glint && t>=.99) {
      glint=true;
      arrival();
    }
    frame(tick);
  }
  tick(start);
}
