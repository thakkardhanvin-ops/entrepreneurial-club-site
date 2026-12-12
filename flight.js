// Original Paper Route scene, built from the YES Orbit Gallery.
(() => {
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const space=document.querySelector('.landscape'),plane=document.querySelector('.launch');
const svgNS='http://www.w3.org/2000/svg';
function build(){
 const phone=!matchMedia('(min-width:46rem)').matches;
 const letters=[];
 function tier(fill,d){letters.push('<path fill="'+fill+'" d="'+d+'" filter="url(#lift)"/>')}
 function tower(x,y,w,dome=true){
   const a=w/2;
   return ' M'+x+' 782V'+y+'h-4v-7h4v-32h-3v-4h3'+(dome?'q0 -16 '+a+' -24v-13h2v13q'+(a-2)+' 8 '+(a-2)+' 24':'h'+w)+'h3v4h-3v32h4v7h-4V782Z';
 }
 function scene(){
   let pal='M606 785V710h46v-12h104v-19h146v-35h94v-12h83V592h128v59h151v-17h116v180Z';
   for(const [x,y,w] of [[715,681,38],[819,643,45],[892,641,31],[955,617,34],[1000,552,31],[1076,587,66],[1187,590,36],[1307,614,45],[1407,613,40]]){
      pal+=tower(x,y,w);
   }
   pal+=' M1020 641 V558 H1053 V546 H1059 V498 H1050 L1050 492 H1059 V475 H1067 V455 H1078 L1088 413 L1099 455 H1110 V475 H1117 V492 H1126 V498 H1117 V554 H1134 V674Z';
   const windows=[];
   for(let i=0;i<28;i++){
    const x=737+i*26,y=x<895?693:x<1016?654:x<1192?610:665;
    windows.push('<path fill="#e5c69b" d="M'+x+' '+y+'v-19q6-15 12 0v19z"/>');
   }
   for(let i=0;i<4;i++) windows.push('<path fill="#f5d9a9" d="M'+(1065+i*12)+' 536v-22q4 -10 8 0v22Z"/>');
   tier('#937b64',pal);letters.push(windows.join(''));
 }
 const cx=1036,cy=363,r=256;
 letters.push('<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="#feba19"/>');
 for(let i=0;i<15;i++)letters.push('<path stroke="#fff3d0" stroke-width="'+(i*.52+1)+'" d="M752 '+(cy+i*15)+'h553"/>');
 const cloud='M0 50 Q5 39 29 38 Q43 10 78 22 Q115 -29 160 24 Q191 9 203 40 Q226 37 243 50Z';
 for(const [x,y,s] of [[1165,177,.94],[725,275,.57],[1257,283,.5],[646,472,.38]]){
   letters.push('<path transform="translate('+x+' '+y+') scale('+s+')" d="'+cloud+'" fill="#fef9f5" filter="url(#lift)"/>');
 }
 letters.push('<path d="M483 780 C456 571 925 624 837 451 C792 360 659 494 772 513 C861 531 882 399 952 363" fill="none" stroke="#021a46" stroke-dasharray="11 12" stroke-width="3.6" stroke-linecap="round"/>');
 for(const [x,y,s] of [[909,117,.77],[948,91,.51],[1221,380,.88],[1260,361,.56],[1312,412,.49]]){
 letters.push('<path transform="translate('+x+' '+y+') scale('+s+')" d="M-40 0 Q-18 -5 0 10 Q11 -11 39 -13 Q15 -4 1 18 Q-17 3 -40 0" fill="#021a46"/>');
 }
 tier('#ecd5b4','M287 795Q518 679 653 662T1090 566Q1292 544 1544 389V820H287Z');
 tier('#d6b58b','M-5 650Q471 782 709 690T1122 607T1544 479V821H-5Z');
 scene();
 tier('#a68b6b','M0 756Q211 639 507 733T1011 682Q1151 635 1261 634T1540 524V812H0Z');
 tier('#25436a','M-8 680 Q221 720 399 729 T777 730T1138 701 Q1372 567 1540 600V811H-8Z');
 tier('#021a46','M-8 703 Q332 692 477 743 T937 731 Q1248 614 1540 676V816H-8Z');
 space.innerHTML='<svg viewBox="'+(phone?'575 36 890 750':'0 0 1440 794')+'" preserveAspectRatio="none" xmlns="'+svgNS+'"><defs><filter id="lift" x="-30%" y="-40%" width="160%" height="210%"><feDropShadow dx="1" dy="8" stdDeviation="8" flood-color="#452b15" flood-opacity=".18"/></filter></defs>'+letters.join('')+'</svg>';
}
matchMedia('(min-width:46rem)').addEventListener('change',build);
build();
plane.addEventListener('click',()=>{
 plane.getAnimations().forEach(a=>a.cancel());
 if(reduced.matches){plane.animate([{filter:'brightness(1.5)'},{filter:'brightness(1)'}],{duration:220});return}
 plane.animate([{transform:'rotate(-6deg)'},{offset:.28,transform:'translate(115vw,-55vh) rotate(-16deg)'},{offset:.29,transform:'translate(-120vw,44vh) rotate(19deg)'},{offset:.75,transform:'translate(-22%,12%) rotate(0deg)'},{transform:'rotate(-6deg)'}],{duration:1500,easing:'cubic-bezier(.35,.1,.23,1)'});
});
})();
