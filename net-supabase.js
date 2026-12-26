/* Online rooms over Supabase Realtime. Gives the game the same "room" interface it already uses.
   The host's messages go on one channel; each guest sends on its own channel that only the host hears,
   which keeps four players under the free plan's 100 messages per second. */
(()=>{
const URL_='https://tkywyckpvovdvsciectv.supabase.co',KEY='sb_publishable_jjvpJgNrAsph2iIYK0uT4A_hwoUUasr';
if(!window.supabase)return;
const me=Math.random().toString(36).slice(2,10);
let client;
async function join(name){
  client=client||window.supabase.createClient(URL_,KEY,{auth:{persistSession:false},realtime:{params:{eventsPerSecond:30}}});
  const peers={},subs=[],guests={};let mine={},sent=0,timer=0,isHost=null,dead=false,last='';
  const open=(topic,on)=>new Promise((ok,fail)=>{
    const ch=client.channel(topic,{config:{broadcast:{self:false}}});
    if(on)ch.on('broadcast',{event:'p'},m=>on(m.payload)).on('broadcast',{event:'bye'},m=>gone(m.payload.from));
    const t=setTimeout(()=>fail(Error('timeout')),8000);
    ch.subscribe(s=>{if(s==='SUBSCRIBED'){clearTimeout(t);ok(ch)}else if(s==='CHANNEL_ERROR'||s==='TIMED_OUT'){clearTimeout(t);fail(Error(s))}});
  });
  const tell=()=>subs.forEach(f=>f({peers:[{peer:me,sameTab:true,presence:mine},...Object.entries(peers).map(([p,v])=>({peer:p,sameTab:false,presence:v.data}))]}));
  const gone=id=>{if(peers[id]){delete peers[id];tell()}};
  function heard(m){
    if(!m||typeof m.from!=='string'||!m.data)return;
    peers[m.from]={data:m.data,at:Date.now()};
    // the host listens to each new guest's own channel
    if(isHost&&m.data.g&&!guests[m.from]&&Object.keys(guests).length<6){guests[m.from]=1;open(name+'-g-'+m.from,heard).then(ch=>guests[m.from]=ch).catch(()=>delete guests[m.from])}
    tell();
  }
  const hub=await open(name,heard);
  let own=null,opening=false;
  function wait(){ // smallest gap between sends
    if(mine.h){const ph=mine.s&&mine.s.ph;return ph==='race'||ph==='count'?83:ph==='done'?150:500}
    return 125;
  }
  function flush(){
    timer=0;if(dead)return;
    const ch=isHost?hub:own;
    if(!ch){ // a guest says hello on the shared channel until its own channel is open
      hub.send({type:'broadcast',event:'p',payload:{from:me,data:mine}});
      if(!opening){opening=true;open(name+'-g-'+me).then(c=>own=c).catch(()=>opening=false)}
    }else ch.send({type:'broadcast',event:'p',payload:{from:me,data:mine}});
    sent=Date.now();last=JSON.stringify(mine);
  }
  let hello=0;
  const beat=setInterval(()=>{
    let lost=false;for(const[id,v]of Object.entries(peers))if(Date.now()-v.at>6000){delete peers[id];lost=true}
    if(lost)tell();
    if(!mine.h&&!mine.g)return;
    if(mine.g&&own&&++hello%2===0)hub.send({type:'broadcast',event:'p',payload:{from:me,data:mine}});
    if(Date.now()-sent>900&&!timer)flush(); // keep-alive while nothing changes
  },1000);
  const bye=()=>{for(const ch of[hub,own])if(ch)ch.send({type:'broadcast',event:'bye',payload:{from:me}})};
  addEventListener('pagehide',bye);
  return{
    presence:async p=>{
      mine={...mine,...p};if(isHost===null)isHost=!!mine.h;
      if(dead||timer)return;
      if(mine.g&&JSON.stringify(mine)===last)return; // guests only send what changed
      const due=sent+wait()-Date.now();
      if(due<=0)flush();else timer=setTimeout(flush,due);
    },
    onPeers:f=>{subs.push(f);setTimeout(tell);return()=>{const i=subs.indexOf(f);if(i>=0)subs.splice(i,1)}},
    leave:()=>{if(dead)return;dead=true;bye();clearInterval(beat);clearTimeout(timer);removeEventListener('pagehide',bye);
      setTimeout(()=>{for(const ch of[hub,own,...Object.values(guests)])if(ch&&ch!==1)client.removeChannel(ch)},300)}
  };
}
window.claude={use:async n=>n==='room'?{join}:null};
})();
