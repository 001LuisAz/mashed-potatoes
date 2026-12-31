/* Little how-to-play pictures shown during the race, only when the player seems to need them. */
(()=>{
const hand='<path d="M0 0c0-5 8-5 8 0v17l3 1v-3c0-4 7-4 7 0v5l2 .5v-3c0-4 6-4 6 0v4l2 .5v-2c0-4 6-3.5 6 .5v13c0 10-6 17-15 17h-5c-6 0-9-3-13-9l-8-12c-2.5-4 3-7 6-4l4 4z" fill="#fff" stroke="#1d1b2e" stroke-width="2.5" stroke-linejoin="round"/>';
const box=document.createElement('div');box.id='tip';box.hidden=true;box.setAttribute('role','status');
const drag='<svg viewBox="0 0 120 130" width="120" height="130" aria-hidden="true"><path d="M60 92V30" stroke="#ffd93d" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 12"/><path d="M46 36L60 18L74 36" fill="none" stroke="#ffd93d" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><g class="swipe"><g transform="translate(56 66)">'+hand+'</g></g></svg><b>Hold and drag to drive</b>';
const two='<svg viewBox="0 0 150 110" width="150" height="110" aria-hidden="true"><circle cx="40" cy="38" r="15" fill="none" stroke="#fff" stroke-width="3"/><g transform="translate(36 38)">'+hand+'</g><g class="tap"><circle class="ring" cx="112" cy="38" r="17" fill="none" stroke="#ffd93d" stroke-width="4"/><g transform="translate(108 38)">'+hand+'</g></g></svg><b>Tap with a 2nd finger to use your power</b><span></span>';
document.body.append(box);
let slow=0,held=0,used=0,item=null,kind='',prev=performance.now();
function show(k){
  if(k===kind)return;kind=k;box.hidden=!k;if(!k)return;
  box.innerHTML=k==='drag'?drag:two;
  if(k==='two')box.querySelector('span').textContent=NAME[item]||'';
}
function tick(now){
  requestAnimationFrame(tick);const dt=Math.min(.1,(now-prev)/1000);prev=now;
  const c=typeof G==='object'&&G&&G.cars&&mine();
  const on=c&&$('menu').hidden&&$('title').hidden&&$('tracks').hidden&&$('prof').hidden&&c.dead<=0;
  if(!on||(G.phase!=='race'&&G.phase!=='count')){slow=held=0;item=null;return show('')}
  // not moving, crawling or going backwards
  const forward=c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a);
  if(G.phase==='count')slow=touch?0:1.5;else if(c.stun>0)slow=0;else slow=forward<120?slow+dt:Math.max(0,slow-dt*4);
  if(c.item!==item){item=c.item;held=0;kind==='two'&&show('')}else if(item)held+=dt;
  if(!item&&kind==='two')used++;
  // first time the power tip comes quickly, later only if it is left unused for long
  const wait=used?6:2;
  show(slow>1.4?'drag':item&&held>wait&&held<wait+6?'two':'');
}
requestAnimationFrame(tick);
})();
