import {session, start} from './paper.js?v=$Format:%H$';
import ink,{stillSignature} from './ink.js?v=$Format:%H$';
import log from './log.js?v=$Format:%H$';
import pilot from './pilot.js?v=$Format:%H$';
import lift from './lift.js?v=$Format:%H$';

// One plane from arrival to signature to guide. Follow the scroll independently
// of the tap, including when the visitor starts scrolling before touchdown.
function chosenFlight(root){
 const {plane,hero,on,cleanup}=root;
 const journey=log(root);
 const original=plane.getAttribute('aria-label');
 plane.setAttribute('aria-label','Write YES! in the sky');
 cleanup(()=>plane.setAttribute('aria-label',original));
 let pen,queued=false;
 on(plane,'click',event=>{
   event.stopImmediatePropagation();
   if(pen)pen.launch();
   else queued=true
 },true);
 const takeoff=session();
 cleanup(takeoff.dispose);
 function land(){
   takeoff.dispose();
   journey.update();
   pen=ink(root);
   journey.update();
   if(queued)pen.launch()
 }
 if(hero.getBoundingClientRect().top < -65)land();
 else pilot({...takeoff,onLand:land})
}


start((page,quiet)=>{
  if(!quiet)lift(page);
  const layout=matchMedia('(min-width:46rem)');
  const compact=matchMedia('(min-width:35rem) and (width < 46rem)');
  let scene;
  function connect(){
    scene?.dispose();
    scene=session();
    const {plane,svg,on,cleanup}=scene;
    if(!plane||!svg)return;
    const view=svg.getAttribute('viewBox');
    const fit=()=>svg.setAttribute('viewBox',compact.matches?'0 0 1440 794':view);
    fit();on(compact,'change',fit);
    cleanup(()=>svg.setAttribute('viewBox',view));
    if(quiet||!window.ResizeObserver)stillSignature(scene);
    else chosenFlight(scene);
  }
  connect();
  // flight.js rebuilds the skyline at this breakpoint. Rebind to its new SVG.
  page.on(layout,'change',()=>page.frame(connect));
  page.cleanup(()=>scene?.dispose());
});
