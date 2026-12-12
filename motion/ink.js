const signature = [
  ['M39 53 C26 117 77 181 135 48 C100 110 98 195 42 209 C5 217 30 165 127 141',460],
  ['M244 62 C182 20 107 118 187 118 C242 111 175 97 143 156 C120 207 193 195 234 161',370],
  ['M339 76 C351 7 196 79 270 115 C419 170 208 228 245 160 Q249 154 265 152',400],
  ['M391 53 Q375 91 369 136',112],['M364 166L361 170',55],
  ['M81 235 Q202 195 397 216',200]
];
// A stationary alternative to the flight for people who prefer reduced motion.
export function stillSignature({plane,on,cleanup}){
  const wing=plane.querySelector('svg');
  const paths=[...wing.children], label=plane.getAttribute('aria-label');
  const group=document.createElementNS(wing.namespaceURI,'g');
  for(const [i,[d]] of signature.entries()){
    for(const outline of [true,false]){
      const line=document.createElementNS(wing.namespaceURI,'path');
      line.setAttribute('d',d);line.setAttribute('fill','none');
      line.setAttribute('stroke',outline?'#fef9f5':i===5?'#ba7203':'#021a46');
      line.setAttribute('stroke-width',outline?18:i===5?7:12);
      line.setAttribute('stroke-linecap','round');group.append(line)
    }
  }
  plane.setAttribute('aria-label','Show YES! on the paper plane');
  plane.setAttribute('aria-pressed','false');
  on(plane,'click',e=>{
    e.stopImmediatePropagation();
    const show=!group.isConnected;
    if(show)wing.append(group);else group.remove();
    paths.forEach(p=>p.style.display=show?'none':'');
    plane.setAttribute('aria-pressed',String(show))
  },true);
  cleanup(()=>{
    group.remove();paths.forEach(p=>p.style.display='');
    plane.removeAttribute('aria-pressed');plane.setAttribute('aria-label',label)
  })
}

// Signed Flight. Draw the signature in the aircraft’s own coordinate system.
export default function ink({ svg, plane, animate, cleanup, on }) {
  const wing = plane.querySelector('svg');
  const navy = '#021a46', gold = '#feba19', paper = '#fef9f5';
  const ease = 'cubic-bezier(.23,.7,.26,1)';
  const ns = 'http://www.w3.org/2000/svg';
  const node = (parent, tag, attrs = {}) => {
    const child = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) child.setAttribute(key, value);
    parent.append(child);
    return child;
  };
  const path = (parent, d, stroke = navy, width = 3) =>
    node(parent, 'path', { d, stroke, 'stroke-width':width, fill:'none',
      'stroke-linecap':'round', 'stroke-linejoin':'round' });
  const group = parent => node(parent, 'g', {'pointer-events':'none'});
  function wrap(parent) {
    const art = [...parent.childNodes].filter(el => el.localName !== 'defs');
    const g = group(parent);
    g.append(...art);
    cleanup(() => g.replaceWith(...art));
    return g;
  }
  const jet = wrap(wing);
  // Keep pen strokes on their own sheet so painting a line does not keep
  // invalidating the landscape’s drop-shadow filters.
  const sheet = svg.cloneNode(false);
  sheet.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden';
  svg.after(sheet);
  const originalStyle = wing.getAttribute('style');
  wing.setAttribute('style', (originalStyle || '') + ';overflow:visible');
  const caption = group(sheet);
  sheet.dataset.penCue='';
  let strokes = [], airborne = false, signing;
  cleanup(() => {
    [sheet,signing].forEach(el => el?.remove());
    if(originalStyle === null) wing.removeAttribute('style');
    else wing.setAttribute('style', originalStyle);
  });
  const play = (el, keyframes, duration, delay=0, easing='linear', fill='backwards') => {
    const run = animate(el, keyframes, { duration, delay, easing, fill });
    if (strokes) strokes.push(run);
    return run;
  };
  const line = (el, delay, duration, easing='linear') => {
    el.setAttribute('pathLength', '1');
    el.setAttribute('stroke-dasharray', '1 1');
    play(el, [{strokeDashoffset:1},{strokeDashoffset:0}],duration,delay,easing);
    return el;
  };
  const fade = (el, delay, duration) => play(el,[{opacity:1},{opacity:0}],duration,delay,'linear','both');
  const sparkle = 'M0 -25Q3 -2 22 0Q2 2 0 25Q-3 2 -22 0Q-3 -2 0 -25Z';

  // The handwritten invitation stays visible until the first launch.
  const invitation = node(caption,'text',{x:711,y:210,fill:navy,transform:'rotate(-10 711 210)',
    style:'font:620 39px Marker,cursive'});
  invitation.textContent='Tap me!';
  play(invitation,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}],420,0);
  const arrow=path(caption,'',navy,3.4);
  const placeArrow=()=>{
    // The compact split-screen layout needs the note above the wing.
    const compact=matchMedia('(min-width:35rem) and (width < 46rem)').matches;
    const box=svg.getAttribute('viewBox');
    if(sheet.getAttribute('viewBox')!==box)sheet.setAttribute('viewBox',box);
    caption.setAttribute('transform',compact?'translate(52 -143)':'translate(0 0)');
    const view=caption.getScreenCTM(), craft=wing.getScreenCTM();
    if(!view || !craft || !caption.isConnected || !view.a || !view.d) return;
    const corner=new DOMPoint(6,40).matrixTransform(view.inverse().multiply(craft));
    const x=compact?corner.x-6:Math.max(836,corner.x-14), y=compact?corner.y-18:corner.y+9;
    // Set the arrowhead using the tangent of the final curve.
    const a=Math.atan2(y-209,x-817);
    const point=angle=>[x-22*Math.cos(angle),y-22*Math.sin(angle)].join(' ');
    arrow.setAttribute('d','M713 222Q768 203 819 202M790 205C840 209 809 270 787 243Q773 217 800 210Q817 209 '+x+' '+y+
      'M'+point(a+.57)+'L'+x+' '+y+'L'+point(a-.57));
  };
  placeArrow();
  on(window,'resize',placeArrow);
  line(arrow,210,520,ease);
  const changed=new ResizeObserver(placeArrow);
  changed.observe(plane);changed.observe(svg);
  const camera=new MutationObserver(placeArrow);
  camera.observe(svg,{attributes:true,attributeFilter:['viewBox']});
  cleanup(()=>{changed.disconnect();camera.disconnect()});

  function pop(x,y,delay,scale) {
    const star=node(signing,'path',{d:sparkle,stroke:navy,'stroke-width':2.4,fill:gold});
    const pose=(r,z)=>({transform:'translate('+x+'px,'+y+'px) rotate('+r+'deg) scale('+z*scale+')'});
    play(star,[pose(-36,0),{...pose(8,1.1),offset:.44},pose(20,0)],640,delay,ease,'both');
  }

  function launch() {
    if (airborne) return;
    airborne=true;
    if(strokes){
      for(const animation of strokes) if(animation.playState!=='finished' && animation.playState!=='idle') animation.finish();
      strokes=null;
      caption.remove();
    }
    signing = group(wing);
    const flyer = jet.cloneNode(true);
    signing.dataset.signature='yes';
    // The crease at the back becomes a fountain-pen nib.
    const pose = (x,y,s=.145,r=-3) =>
      'translate('+x+'px,'+y+'px) rotate('+r+'deg) scale('+s+') translate(-118px,-129px)';
    const moves = [{transform:pose(118,129,1,0),at:0}];
    let t=0;
    for(const [i,[d,ms]] of signature.entries()){
      t+=i===0?315:i===5?140:65;
      const rail=line(path(signing,d,paper,18),t,ms);
      line(path(signing,d,i===5?'#ba7203':navy,i===5?7:12),t,ms);
      const length=rail.getTotalLength(), count=Math.ceil(length/6);
      for(let j=0;j<=count;j++){
        const p=rail.getPointAtLength(length*j/count);
        moves.push({transform:pose(p.x,p.y,.145,6*Math.sin(j/count*Math.PI*2)),at:t+j/count*ms});
      }
      t+=ms;
    }
    pop(97,31,670,.77);
    pop(342,25,1540,.69);
    pop(406,130,1810,1.06);
    pop(56,248,1950,.82);
    moves.push({transform:pose(434,203,.16,-9),at:t+115},
      {transform:pose(535,76,.2,-28),at:t+320},
      {transform:pose(-230,270,.27,2),at:t+321},
      {transform:pose(122,123,1.014,-1),at:t+890},
      {transform:pose(118,129,1,0),at:t+1070});
    const total=t+1070;
    const lettering=group(wing);
    lettering.append(...signing.children);
    signing.append(lettering,flyer);
    // Let the completed name read for a beat as the plane circles back.
    fade(lettering,t+410,356);
    play(jet,[{opacity:0},{opacity:0}],total);
    const journey=play(flyer,moves.map(({at,transform},i)=>({
      transform,offset:at/total,easing:i===0||at===t+321?ease:'linear',
      opacity:at===t+320||at===t+321?0:1
    })),total);
    journey.addEventListener('finish',()=>{
      signing.getAnimations({subtree:true}).forEach(a=>a.cancel());
      signing.remove();
      airborne=false;
    },{once:true});
  }
  on(plane,'pointerenter',()=>{
    if(!airborne && caption.isConnected) play(caption,[{translate:'0 0'},{translate:'5px -4px'},{translate:'0 0'}],360,0,ease);
  });
  return { launch };
}
