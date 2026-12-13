const el=id=>document.getElementById(id),on=(id,f)=>el(id).addEventListener("click",f),show=(id,v)=>el(id).hidden=!v;
function routeMap(canvas,track,run,ghost) {
 let ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height,[x1,x2,z1,z2]=track.bounds;
 let k=min((w-42)/(x2-x1),(h-44)/(z2-z1)),x=n=>(n.x-(x1+x2)/2)*k+w/2,y=n=>(n.z-(z1+z2)/2)*k+h/2;
 ctx.clearRect(0,0,w,h);ctx.beginPath();
 for(let i=0;i<track.N;i+=4){let n=track.nodes[i];ctx.lineTo(x(n),y(n))}
 ctx.closePath();ctx.lineCap=ctx.lineJoin='round';
 ctx.strokeStyle='#170f27cc';ctx.lineWidth=run?25:12;ctx.stroke();ctx.strokeStyle=run?'#fffbec':'#fff8e7';ctx.lineWidth=run?11:6;ctx.stroke();
 function dot(s,r,col){
  const n=track.sample(s);ctx.fillStyle=col;ctx.strokeStyle='#170f27';ctx.lineWidth=r*.32;ctx.beginPath();ctx.arc(x(n),y(n),r,0,TAU);ctx.fill();ctx.stroke();
 }
 if(run){
  for(let pad of run.pads)dot(pad.s,6,'#1cece8');
  for(let a of [...run.rivals].reverse())dot(a.d,11,'#ff6749');
  if(ghost&&ghost.length){let f=ghost[floor((run.clock-run.lapStart)*20)];if(f)dot(f[0]/100,11,'#3affff')}
  let n=track.sample(run.p.d);ctx.save();ctx.translate(x(n),y(n));ctx.rotate(n.a+run.p.heading);
  ctx.fillStyle='#ffdf2d';ctx.beginPath();ctx.moveTo(0,-25);ctx.lineTo(19,19);ctx.lineTo(0,12);ctx.lineTo(-19,19);ctx.closePath();ctx.lineWidth=5;ctx.strokeStyle='#211635';ctx.fill();ctx.stroke();ctx.restore();
 }else dot(0,8,'#ffdc30');
}
function drawDial(p){
 const c=el('dial').getContext('2d');
 c.clearRect(0,0,640,526);
 c.save();c.translate(325,257);
 c.lineCap='butt';c.lineJoin='round';
 let grd=c.createRadialGradient(0,0,74,0,0,264);grd.addColorStop(0,'#120a28a8');grd.addColorStop(1,'#180c2600');
 c.fillStyle=grd;c.fillRect(-273,-257,545,514);
 function arc(r,a,b,width,color){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(0,0,r,a,b);c.stroke()}
 let base=2.8,range=3.836;
 arc(219,base,base+range,27,'#1e142eab');
 for(let i=0;i<42;i++){
  let a=base+i*range/42;
  arc(219,a,a+range/53,16,i<42*p.rpm?i>34?'#ff5146':'#ffdf33':'#ffffff4f');
 }
 arc(189,base,base+range,4,'#ffffff69');arc(189,base,base+range*p.rpm,5,p.rpm>.86?'#ff4a37':'#fff6e2');
 c.transform(1,0,-.145,1,0,0);c.textAlign='center';c.fillStyle='#fffdf4';
 c.shadowColor='#0a061acc';c.shadowBlur=13;c.shadowOffsetY=6;
 c.font='900 158px Arial';let speed=String(round(p.v*3.6));c.fillText(speed,0,52,331);
 c.font='900 31px Arial';c.fillText('KM / H',-48,114);
 c.fillStyle='#ffdc38';c.fillRect(46,78,74,48);c.fillStyle='#1a102c';c.shadowBlur=0;c.shadowOffsetY=0;c.font='900 42px Arial';c.fillText(p.gear,83,117);
 c.fillStyle='#fff9ee';c.font='900 25px Arial';c.fillText('N₂O',-197,202);
 c.fillStyle='#100c23c9';c.fillRect(-158,175,361,36);
 for(let i=0;i<20;i++){c.fillStyle='#ffffff42';c.fillRect(-152+17.5*i,181,15.4,24);c.fillStyle=p.boost?'#ffffff':'#44ffef';c.fillRect(-152+17.5*i,181,15.4*clamp(p.energy*.2-i,0,1),24)}
 c.restore();
}
function makeHud(){
 const motion=el('motion'),c=motion.getContext('2d');
 let notice='',until=0,noticeColor='',noticeSize=0;
 let rnd=randomizer(238),rays=Array.from({length:90},()=>[rnd()*TAU,rnd(),.25+rnd()*.9]);
 function message(txt,seconds=1.12,color='#65fff1'){
  notice=txt;until=performance.now()+seconds*1000;noticeColor=color
 }
 function draw(run,t,ghost,countdown){
  const {p,track}=run;
  el('pos').textContent=run.trial?run.lap:run.place;el('field').textContent=run.trial?' / 2':' / 6';
  el('rankLabel').textContent=run.trial?'当前圈数':'当前排名';
  el('lapName').textContent=run.trial?'单圈计时':'第 '+run.lap+' / 2 圈';
  el('timer').textContent=run.clock?timeText(run.trial?run.clock-run.lapStart:run.clock):'0:00.000';
  el('record').textContent=run.trial?'最快  '+timeText(ghost?.time):run.times.length?'首圈  '+timeText(run.times[0]):courses[track.idx].name;
  const gap=el('gap'),line=ghost?.data;
  if(run.trial&&line?.length>1&&run.clock>run.lapStart){
   const d=(p.d-(run.lap-1)*track.length)*100;
   let lo=0,hi=line.length-1;
   while(hi-lo>1){let mid=(lo+hi)>>1;if(line[mid][0]<=d)lo=mid;else hi=mid}
   const u=clamp((d-line[lo][0])/max(1,line[hi][0]-line[lo][0]),0,1);
   const diff=run.clock-run.lapStart-(lo+u)*.05;
   gap.textContent=(diff>0?'+':'−')+abs(diff).toFixed(2)+' s';
   gap.style.color=diff>0?'#ffbda7':'#4dffbc';
  }else gap.textContent='';
  if(countdown>0){el('count').textContent=ceil(countdown);el('count').style.opacity='.99';el('count').style.transform='translateX(-50%) skew(-10deg) scale('+(1+.26*pow(countdown%1,5))+')'}
  else{el('count').textContent=run.clock<1?'GO!':'';el('count').style.opacity=clamp((1-run.clock)*3,0,1);el('count').style.transform='translateX(-50%) skew(-10deg)'}
  show('tip',countdown>0||run.clock<3.8||p.v<.1);
  const ev=el('event');ev.style.color='#73fff0';
  if(countdown>0)ev.textContent='';
  else if(run.clock<1.18)ev.textContent='';
  else if(until>performance.now()){ev.textContent=notice;ev.style.color=noticeColor}
  else if(p.drifting&&p.driftLen>4)ev.textContent='漂移  '+round(p.driftLen)+' m';
  else if(p.boost)ev.textContent='氮气加速';
  else if(p.draft>.38)ev.textContent='尾流充能';
  else ev.textContent='';
  let nav=el('nav'),turn=0,l=0;
  if(p.v>19){
   for(let d=12;d<min(160,p.v*2.32);d+=6){
    let q=track.sample(p.d+d);
    if(abs(q.k)>.0077){turn=q.k;l=d;break}
   }
  }
  if(turn){
   nav.hidden=false;let path=el('navPath');path.parentElement.style.transform=turn<0?'scaleX(-1)':'none';
   let hard=abs(track.sample(p.d+l+14).k)*p.v*p.v>(run.pro?34:42);
   path.style.stroke=hard?'#ff6948':'#ffdc35';nav.lastElementChild.textContent=l<24?(hard?'减速':'入弯'):round(l/5)*5+' m';
  }else nav.hidden=true;
  if(motion.width!==innerWidth||motion.height!==innerHeight){motion.width=innerWidth;motion.height=innerHeight}
  const w=motion.width,h=motion.height;
  c.clearRect(0,0,w,h);
  if(p.boost||p.pad>0||p.hit>0||p.v>69){
   let f=p.boost||p.pad>0?1:clamp((p.v-69)/23,0,.5);
   const grad=c.createRadialGradient(w*.5,h*.5,h*.22,w*.5,h*.5,w*.63);
   grad.addColorStop(0,'rgba(0,0,0,0)');grad.addColorStop(1,p.hit>0?'rgba(255,38,14,'+p.hit*.83+')':'rgba(27,181,255,'+f*.48+')');
   c.fillStyle=grad;c.fillRect(0,0,w,h);
   c.lineWidth=1.45;c.beginPath();
   for(let [a,o,s] of rays){
    let r=mod(o+t*1.92,1)*.51+.29;
    c.moveTo(w*(.5+cos(a)*r),h*(.42+sin(a)*r));
    r+=s*.16;c.lineTo(w*(.5+cos(a)*r),h*(.42+sin(a)*r));
   }
   c.strokeStyle='rgba(212,252,255,'+f*.39+')';c.stroke();
  }
  routeMap(el('map'),track,run,ghost?.data);drawDial(p);
 }
 return {draw,message,clear(){until=0}};
}
