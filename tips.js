/* Small how-to-play pictures for a player's first two matches, only when they seem to need them. */
(()=>{
const hand='<path d="M0 0c0-5 8-5 8 0v17l3 1v-3c0-4 7-4 7 0v5l2 .5v-3c0-4 6-4 6 0v4l2 .5v-2c0-4 6-3.5 6 .5v13c0 10-6 17-15 17h-5c-6 0-9-3-13-9l-8-12c-2.5-4 3-7 6-4l4 4z" fill="#fff" stroke="#1d1b2e" stroke-width="2.5" stroke-linejoin="round"/>';
const box=document.createElement('div');box.id='tip';box.hidden=true;box.setAttribute('role','status');
// the drag picture is turned so the finger moves the way the road goes
const drag='<svg viewBox="0 0 100 100" width="68" height="68" aria-hidden="true"><g class="turn"><path d="M50 76V26" stroke="#ffd93d" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 11"/><path d="M38 28L50 13L62 28" fill="none" stroke="#ffd93d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g><g class="hand" transform="translate(46 46)">'+hand+'</g></svg><b>Drag towards the arrow</b>';
const two='<svg viewBox="0 0 150 90" width="84" height="50" aria-hidden="true"><circle cx="40" cy="28" r="15" fill="none" stroke="#fff" stroke-width="3"/><g transform="translate(36 28)">'+hand+'</g><g class="tap"><circle class="ring" cx="112" cy="28" r="17" fill="none" stroke="#ffd93d" stroke-width="4"/><g transform="translate(108 28)">'+hand+'</g></g></svg><b>Tap a 2nd finger to fire</b><span></span>';
document.body.append(box);
let games=0;try{games=+localStorage.getItem('mashed-tips')||0}catch(e){}
let running=false,slow=0,held=0,shows=0,item=null,kind='',prev=performance.now();
function show(k){
  if(k===kind)return;kind=k;box.hidden=!k;if(!k)return;
  box.innerHTML=k==='drag'?drag:two;
  if(k==='two')box.querySelector('span').textContent=NAME[item]||'';
}
// turn the arrow and the finger's path along the road, a little ahead of the car
function aim(c){
  const a=ARENA()?c.a:dirAt((c.i+5)%N),t=box.querySelector('.turn'),h=box.querySelector('.hand');if(!t)return;
  t.setAttribute('transform','rotate('+(a*180/Math.PI+90)+' 50 50)');
  const k=(performance.now()/1300)%1,d=-24+48*Math.min(1,k/.8);
  h.setAttribute('transform','translate('+(46+Math.cos(a)*d)+' '+(46+Math.sin(a)*d)+')');
}
function tick(now){
  requestAnimationFrame(tick);const dt=Math.min(.1,(now-prev)/1000);prev=now;
  const c=typeof G==='object'&&G&&G.cars&&mine();
  const playing=c&&(G.phase==='race'||G.phase==='count');
  if(playing&&!running){games++;shows=0;try{localStorage.setItem('mashed-tips',games)}catch(e){}}
  running=!!playing;
  const on=playing&&games<=2&&$('menu').hidden&&$('title').hidden&&$('tracks').hidden&&$('prof').hidden&&c.dead<=0;
  if(!on){slow=held=0;item=null;return show('')}
  // the driving tip is only for someone who is being left behind: never at the start, never when reversing
  const forward=c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a),speed=Math.hypot(c.vx,c.vy);
  const behind=ARENA()||G.cars.some(o=>o!==c&&o.prog-c.prog>8);
  slow=G.phase==='race'&&G.time>3&&behind&&c.stun<=0&&forward>-20&&speed<120?slow+dt:0;
  if(c.item!==item){item=c.item;held=0;kind==='two'&&show('')}else if(item)held+=dt;
  // the power tip: after 5 seconds unused, once more 5 seconds later, twice per match
  let power=false;
  if(item){const n=held>=13?2:held>=5?1:0;
    if(kind==='two')power=held<8||held>=13&&held<16;
    else if(shows<2&&(n===1&&held<8||n===2&&held<16)){power=true;shows++}}
  show(slow>(ARENA()?5:1.5)?'drag':power?'two':'');
  if(kind==='drag')aim(c);
}
requestAnimationFrame(tick);
})();
