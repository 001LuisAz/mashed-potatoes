/* Sound: music per screen and track, plus effects worked out from the game state,
   so the host and the guests hear the same things without sending anything extra. */
(()=>{
const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
let ctx,master,musicBus,sfxBus,engine=null,engineGain,cur=null,curName='',prev=null;
let muted=false;try{muted=localStorage.getItem('mashed-mute')==='1'}catch(e){}
const bufs={},last={};
const load=name=>bufs[name]||(bufs[name]=fetch('sound/'+name+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()})
  .then(a=>new Promise((ok,no)=>ctx.decodeAudioData(a,ok,no))).catch(()=>{delete bufs[name];return null}));
const FX=['tick','click','beep','go','engine','nitro','rocket','homing','banana','bomb','laser','gun','air','boom','crash','wreck','pickup','skid','lap'];
function init(){
  if(ctx){if(ctx.state!=='running')ctx.resume();return}
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){} // iPhone: play even with the silent switch on
  ctx=new AC();master=ctx.createGain();master.connect(ctx.destination);master.gain.value=muted?0:1;
  musicBus=ctx.createGain();musicBus.gain.value=.38;musicBus.connect(master);
  sfxBus=ctx.createGain();sfxBus.gain.value=.8;sfxBus.connect(master);
  engineGain=ctx.createGain();engineGain.gain.value=0;engineGain.connect(sfxBus);
  FX.forEach(load);ctx.resume();
}
function play(name,vol=1,gap=.08){
  if(!ctx||muted||vol<=.02)return;const now=ctx.currentTime;if(now-(last[name]??-9)<gap)return;last[name]=now;
  load(name).then(b=>{if(!b)return;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;g.gain.value=vol;s.connect(g);g.connect(sfxBus);s.start()});
}
function music(name){
  if(!ctx||name===curName)return;curName=name;
  const old=cur;cur=null;if(old){old.g.gain.setTargetAtTime(0,ctx.currentTime,.25);old.s.stop(ctx.currentTime+1.2)}
  if(!name)return;
  load('music-'+name).then(b=>{if(!b){if(curName===name)curName='';return}if(curName!==name||cur)return;
    const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.loop=name!=='win';g.gain.value=0;g.gain.setTargetAtTime(1,ctx.currentTime,.3);s.connect(g);g.connect(musicBus);s.start();cur={s,g}});
}
// quieter the further it is from the middle of the screen
const near=(x,y)=>Math.max(0,1-Math.hypot(x-cam.x,y-cam.y)/1600);
function snap(){
  const c=mine();
  return{ph:G.phase,n:Math.ceil(G.count),G,cars:G.cars.map(o=>({item:o.item,dead:o.dead>0,boost:o.boost,gun:o.gun,slip:o.slip,hp:o.hp})),laps:c?c.laps:0,
    rocket:G.shots.filter(s=>s.kind==='rocket').length,homing:G.shots.filter(s=>s.kind==='homing').length,
    banana:G.drops.filter(d=>d.type==='banana').length,bomb:G.drops.filter(d=>d.type==='bomb').length,air:G.strikes.length,fx:new Set(G.fx)};
}
function tick(){
  requestAnimationFrame(tick);
  if(!ctx||typeof G!=='object'||!G||!G.cars)return;
  const lobby=G.phase==='menu'||G.phase==='wait'||!$('title').hidden||!$('menu').hidden;
  music(lobby?'menu':G.phase==='done'?'win':track);
  const c=mine(),now=snap(),was=prev&&prev.G===G?prev:null;prev=now;
  // engine: one loop for your own car, pitch follows speed
  if(!engine)load('engine').then(b=>{if(!b||engine)return;engine=ctx.createBufferSource();engine.buffer=b;engine.loop=true;engine.loopStart=.08;engine.loopEnd=b.duration-.08;engine.connect(engineGain);engine.start()});
  const driving=!lobby&&c&&c.dead<=0&&(G.phase==='race'||G.phase==='count'),v=driving?Math.min(1,Math.hypot(c.vx,c.vy)/600):0;
  engineGain.gain.setTargetAtTime(driving?.1+v*.2:0,ctx.currentTime,.1);
  if(engine)engine.playbackRate.setTargetAtTime(.7+v*.9,ctx.currentTime,.12);
  if(!was||lobby)return;
  if(G.phase==='count'&&now.n!==was.n&&now.n>0||was.ph==='wait'&&G.phase==='count')play('beep',.8);
  if(was.ph==='count'&&G.phase==='race')play('go',.9);
  G.cars.forEach((o,i)=>{const a=was.cars[i],b=now.cars[i];if(!a)return;const vol=o===c?1:near(o.x,o.y);
    if(b.boost>a.boost+.5)play('nitro',vol);
    if(b.gun>0&&b.dead===false)play('gun',vol*.6,.8);
    if(b.slip>a.slip+.3)play('skid',vol*.8,.4);
    if(b.dead&&!a.dead)play('wreck',Math.max(vol,.4));
    else if(o===c&&a.hp-b.hp>2)play('crash',.7,.3);
  });
  if(c&&now.cars[G.cars.indexOf(c)]?.item&&!was.cars[G.cars.indexOf(c)]?.item)play('pickup',.8);
  for(const k of['rocket','homing','banana','bomb','air'])if(now[k]>was[k])play(k,.8,.15);
  for(const f of G.fx)if(!was.fx.has(f)){
    if(f.beam)play('laser',.9);
    else if(f.r===125)play('boom',Math.max(.15,near(f.x,f.y)));
    else if(f.r===20&&f.color==='#fff')play('crash',near(f.x,f.y)*.8,.25);
  }
  if(c&&now.laps>was.laps)play('lap',.9);
}
// menu clicks, and the button that turns sound off
const btn=document.createElement('button');btn.id='mute';
const label=()=>{btn.textContent=muted?'🔇':'🔊';btn.setAttribute('aria-label',muted?'Turn sound on':'Turn sound off')};label();
btn.onclick=()=>{muted=!muted;init();master.gain.value=muted?0:1;try{localStorage.setItem('mashed-mute',muted?'1':'0')}catch(e){}label()};
document.body.append(btn);
addEventListener('pointerdown',init,true);addEventListener('keydown',init,true);
addEventListener('click',e=>{const b=e.target.closest?.('button');if(!b||b===btn||!ctx)return;
  play(b.matches('.tile,.card,#avs button,#cols button')?'tick':'click',.9,.04)},true);
document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden)ctx.suspend();else ctx.resume()});
window.Sound={init,play,state:()=>({track:curName,ctx:ctx&&ctx.state,loaded:Object.keys(bufs)})};
requestAnimationFrame(tick);
})();
