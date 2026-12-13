const storage={
 get(key,def){try{let r=localStorage.getItem('sunshift3.'+key);return r?JSON.parse(r):def}catch{return def}},
 set(key,val){try{localStorage.setItem('sunshift3.'+key,JSON.stringify(val));return true}catch{return false}}
};
const sound=makeSound(),render=makeRenderer(),hud=makeHud(),tracks=courses.map((course,i)=>makeTrack(i));
let track=tracks[0],state="menu",run=null,paused=false,help=false,trial=false,pro=!!storage.get('pro',false),paintIndex=clamp(+storage.get('paint',0)||0,0,5),view=0;
let volume=clamp(+storage.get('volume',2)||0,0,2),ghost=null,newLap=false,countdown=0,elapsed=0,prevTime=0,menuElapsed=0,finishDelay=0,clockCarry=0;
const keys=new Set(),finger=new Map();
let toastTimer=0;
function toast(s){
 el('toast').textContent=s;show('toast',true);clearTimeout(toastTimer);toastTimer=setTimeout(()=>show('toast',false),1690)
}
function updateVolume(){
 sound.set(volume);el('volumeIcon').setAttribute('href',['#mute','#sfx','#speaker'][volume]);
 el('audio').title=['静音','仅音效','音乐与音效'][volume]+' · M';
}
function cycleVolume(){volume=(volume+2)%3;storage.set('volume',volume);updateVolume();toast(['已静音','仅音效','音乐与音效'][volume]);sound.fx('click')}
function keyFor(name){return [track.idx,pro?'pro':'std',name].join('.')}
function menuText(){
 const i=track.idx,data=courses[i];
 el('raceTab').classList.toggle('active',!trial);el('timeTab').classList.toggle('active',trial);
 el('level').textContent=pro?'高手':'标准';el('level').title=pro?'切换至标准难度':'切换至高手难度';
 routeMap(el('preview'),track);
 el('route').textContent='0'+(i+1)+'  /  '+data.en;
 el('stage').textContent=data.name;
 el('distance').textContent=(track.length*.001).toFixed(2)+' km  ·  2 圈  ·  '+(trial?'单人':'6 车');
 const best=storage.get(keyFor(trial?'lap':'race'),null);
 el('best').textContent=best?(trial?'最快单圈　':'最佳用时　')+timeText(best.time):(trial?'刷新单圈纪录，留下你的幽灵车':'从第 6 位发车，争夺冠军');
 el('go').firstElementChild.textContent=trial?'开始计时':'开始比赛';
}
function changeTrack(delta){
 if(state!=='menu'||help)return;
 track=tracks[mod(track.idx+delta,3)];
 menuText();render.select(track,paintIndex);render.showroom(menuElapsed);
}
for(let i=0;i<playerColors.length;i++){
 const btn=document.createElement('button');btn.style.background='#'+playerColors[i].toString(16).padStart(6,'0');btn.title=['熔岩红','琥珀黄','海湾蓝','珍珠白','电光紫','石墨灰'][i];btn.setAttribute('aria-label',btn.title);
 btn.classList.toggle('on',i===paintIndex);
 btn.addEventListener('click',()=>{paintIndex=i;storage.set('paint',i);render.paint(i);for(let b of el('paints').children)b.classList.toggle('on',b===btn);sound.fx('click')});el('paints').appendChild(btn)
}
function resetKeys(){keys.clear();finger.clear();for(let b of document.querySelectorAll('#touch button'))b.classList.remove('down')}
function ui(){
 show('home',state==='menu');show('tools',state!=='finish'&&!paused&&!help);show('hud',state==='playing');
 show('pause',state==='playing');show('guide',state==='menu');
 show('overlay',help||paused||state==='finish'&&finishDelay<=0);
 show('manual',help);show('pauseCard',paused&&!help);show('results',state==='finish'&&finishDelay<=0);
}
function home(){
 resetKeys();paused=help=false;state='menu';run=null;sound.pause(true);menuText();render.groupView(true);ui();render.showroom(menuElapsed);
}
function saveLap(){
 if(!trial)return;
 let time=run.times.at(-1);
 if(ghost&&ghost.time<=time)return;
 ghost={time,data:run.ghostData.slice()};newLap=true;
 if(!storage.set(keyFor('lap'),ghost))toast('本次最快圈仅在当前比赛中保留');
}
function finish(){
 saveLap();state='finish';finishDelay=1.05;resetKeys();sound.pause(true);
 let prev=storage.get(keyFor('race'),null),record=!trial&&(!prev||run.clock<prev.time);
 if(record&&!storage.set(keyFor('race'),{time:run.clock}))toast('浏览器无法保存本机纪录');
 let best=min(...run.times);
 el('resultTop').textContent=courses[track.idx].en+'   /   '+(trial?'TIME TRIAL':'FINISH');
 el('resultTitle').textContent=trial?(newLap?'刷新最快圈':'计时完成'):run.place===1?'冠军！':'第 '+run.place+' 名';
 const stats=[['比赛用时',timeText(run.clock)],['第一圈',timeText(run.times[0])],['第二圈',timeText(run.times[1])],['最长漂移',round(run.p.bestDrift)+' m'],['极速',round(topSpeed*3.6)+' km/h']];
 el('stats').replaceChildren();
 for(let [label,value] of stats){let row=document.createElement('div'),b=document.createElement('b');b.textContent=value;row.append(label,b);el('stats').appendChild(row)}
 el('newRecord').textContent=trial?'最快单圈　'+timeText(ghost?.time):record?'★　新的个人纪录':'个人纪录　'+timeText(prev?.time);
 ui();
}
function event(name,v){
 if(name==='hit'){render.impact();sound.fx('hit');return}
 if(name==='drift'){hud.message('漂移  '+v+' m',.81,'#ffed71');return}
 if(name==='pad'){hud.message('氮气  +22',.89);sound.fx('pass');return}
 if(name==='lap'){saveLap();hud.message('最后一圈   '+timeText(run.times[0]),2.1,'#ffe762')}
 if(name==='pass')hud.message('超越！  第 '+v+' 名',.85,'#ffe762');
 sound.fx(name);
 if(name==='finish')finish();
}
let topSpeed=0;
function start(){
 sound.unlock();sound.pause(false);sound.fx('tick');resetKeys();hud.clear();
 paused=false;help=false;state='playing';newLap=false;countdown=3;clockCarry=0;topSpeed=0;
 run=createRun(track,trial,pro,event);ghost=trial?storage.get(keyFor('lap'),null):null;
 render.start(run,paintIndex,!!ghost);ui();
 prevTime=performance.now();render.race(run,0,elapsed,view,false,ghost?.data,true,false);hud.draw(run,elapsed,ghost,countdown)
}
function pause(flag=!paused){
 if(state!=='playing'||help)return;
 paused=flag;resetKeys();sound.pause(paused);prevTime=performance.now();
 el('pausedText').textContent=courses[track.idx].name+'　·　'+(trial?'计时赛':'竞速赛')+'　·　'+(pro?'高手':'标准');
 ui()
}
function guide(){
 if(state==='finish')return;
 if(state==='playing'&&!paused)pause(true);
 help=!help;ui()
}
function toggleView(){
 if(state!=='playing'||paused)return;
 view=(view+1)%3;toast(['远距追车','贴近追车','车头视角'][view]);
}
async function full(){
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
 }catch{toast('可按 F11 切换全屏')}
}
function confirmAction(){
 if(help)guide();else if(paused)pause(false);else if(state==='menu'||state==='finish'&&finishDelay<=0)start()
}
function menuMode(v){trial=v;menuText()}
function toggleLevel(){pro=!pro;storage.set('pro',pro);menuText();toast(pro?'高手模式 · 转向辅助减弱，对手更快':'标准模式 · 转向辅助增强')}
on('go',start);on('guide',guide);on('guide2',guide);on('closeHelp',guide);on('prev',()=>changeTrack(-1));on('next',()=>changeTrack(1));on('choose',()=>changeTrack(1));
on('raceTab',()=>menuMode(false));on('timeTab',()=>menuMode(true));on('level',toggleLevel);
on('full',full);on('audio',cycleVolume);on('pause',()=>pause(true));on('resume',()=>pause(false));on('restart',start);on('quit',home);on('again',start);on('homeBtn',home);
document.addEventListener('pointerdown',()=>{sound.unlock()},{passive:true});
document.addEventListener('click',e=>{let btn=e.target.closest('button');if(btn){if(e.detail)btn.blur();if(!btn.hasAttribute('data-key')&&btn.id!=='audio'&&btn.id!=='go')sound.fx('click')}});
document.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('keydown',e=>{
 let k=e.code;
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if((k==='Space'||k==='Enter')&&document.activeElement?.tagName==='BUTTON'&&(state!=='playing'||paused))return;
 if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();
 if(e.repeat)return;
 sound.unlock();
 if(k==='Escape'||k==='KeyP'){if(help)guide();else pause();return}
 if(k==='KeyH'){guide();return}
 if(k==='KeyM'){cycleVolume();return}
 if(k==='KeyF'){full();return}
 if(k==='Enter'||k==='NumpadEnter'){confirmAction();return}
 if(paused||help)return;
 if(state==='menu'){
  if(k==='ArrowLeft'||k==='KeyA')changeTrack(-1);
  if(k==='ArrowRight'||k==='KeyD')changeTrack(1);
  if(k==='ArrowUp'||k==='ArrowDown')menuMode(!trial);
  if(k==='Space')start();return
 }
 if(state==='playing'){keys.add(k);if(k==='KeyC')toggleView()}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{resetKeys();if(state==='playing')pause(true)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')pause(true);prevTime=performance.now()});
window.addEventListener('resize',()=>{render.resize();if(state==='menu')render.showroom(menuElapsed);else if(paused){render.race(run,0,elapsed,view,false,ghost?.data,countdown>0,false);hud.draw(run,elapsed,ghost,countdown)}});
for(let btn of document.querySelectorAll('[data-key]')){
 const code=btn.dataset.key;
 btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);finger.set(e.pointerId,code);btn.classList.add('down')};
 btn.onlostpointercapture=btn.onpointerup=btn.onpointercancel=e=>{finger.delete(e.pointerId);btn.classList.remove('down')};
}
let lastButtons=[];
function controls(){
 let pad=null;
 try{pad=navigator.getGamepads?.()[0]}catch{}
 let down=k=>keys.has(k)||[...finger.values()].includes(k),btn=i=>pad?.buttons[i]?.pressed,pressed=i=>btn(i)&&!lastButtons[i];
 if(pressed(9))state==='playing'?pause():confirmAction();
 if(pressed(0)&&(state!=='playing'||paused))confirmAction();
 if(pressed(3))toggleView();
 if(pressed(1)&&(help||paused||state==='finish')){if(help)guide();else home()}
 if(state==='menu'){
  if(pressed(14))changeTrack(-1);if(pressed(15))changeTrack(1);
  if(pressed(12)||pressed(13))menuMode(!trial);
 }
 lastButtons=pad?.buttons.map(b=>b.pressed)||[];
 let ax=pad?.axes[0]||0,analog=abs(ax)<.12?0:Math.sign(ax)*(abs(ax)-.12)/.88;
 return {steer:clamp(analog+Number(down('KeyD')||down('ArrowRight'))-Number(down('KeyA')||down('ArrowLeft')),-1,1),gas:max(Number(down('KeyW')||down('ArrowUp')),pad?.buttons[7]?.value||0),brake:max(Number(down('KeyS')||down('ArrowDown')),pad?.buttons[6]?.value||0),hand:down('Space')||!!btn(0),boost:down('ShiftLeft')||down('ShiftRight')||!!btn(2),reverse:down('KeyQ')||!!btn(1)};
}
let lastMenuFrame=0;
function frame(ms){
 requestAnimationFrame(frame);
 let dt=clamp((ms-prevTime)*.001,0,.125);prevTime=ms;
 if(document.hidden)return;
 let input=controls();
 if(paused||help)return;
 elapsed+=dt;
 if(state==='menu'){
  menuElapsed+=dt;if(ms-lastMenuFrame>32){render.showroom(menuElapsed);lastMenuFrame=ms}
  return;
 }
 if(state==='finish'){
  if(finishDelay>0){finishDelay-=dt;if(finishDelay<=0)ui()}
  if(ms-lastMenuFrame>50){render.race(run,0,elapsed,0,false,ghost?.data,false,true);lastMenuFrame=ms}
  return
 }
 render.adapt(ms);
 if(countdown>0){
  let old=ceil(countdown);countdown=max(0,countdown-dt);
  if(old!==ceil(countdown))sound.fx(countdown?'tick':'go');
 }else{
  clockCarry+=dt;
  const fixed=1/120;
  while(clockCarry>=fixed&&!run.done){run.tick(fixed,input);clockCarry-=fixed}
  topSpeed=max(topSpeed,run.p.v);
 }
 const p=run.p;
 sound.update(dt,countdown>0?.16+.46*input.gas:p.rpm,input.gas,p.slip,p.boost||p.pad>0,p.v*3.6);
 if(!run.done){
  render.race(run,dt,elapsed,view,input.reverse,ghost?.data,countdown>0,false);
  hud.draw(run,elapsed,ghost,countdown);
 }
}
updateVolume();render.select(track,paintIndex);home();show('load',false);
prevTime=performance.now();requestAnimationFrame(frame);