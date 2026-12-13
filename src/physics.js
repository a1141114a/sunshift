const ratios=[0,18.4,29.2,41.7,54.5,66.8,80], drivers=['NOVA','KAI','IRIS','RAY','MILO'];
const playerColors=[0xff3020,0xffc62d,0x09d5ea,0xf2f5ff,0xc454ff,0x26314d];
const padPatterns=[[[228,-3.5],[649,3.8],[1035,-4],[1580,4.4],[2010,-4.8],[2460,2],[2915,-3]],[[135,3.2],[475,-3.9],[984,-4],[1390,3.5],[1900,-4.5],[2220,3],[2775,-3],[3365,4],[3640,-2]],[[180,-4],[494,3.8],[936,3],[1424,-3.7],[1860,3.3],[2050,-3.5],[2600,-3],[2990,3.6],[3450,4.1],[3780,-3.7]]];
function createRun(track,trial,pro,notify){
 const L=track.length,off=trial?0:-40;
 const pads=padPatterns[track.idx].map(([s,x])=>({s,x,lit:0}));
 let p={d:off,x:trial?0:3.1,v:0,steer:0,heading:0,yaw:0,slide:0,slip:0,drifting:false,driftLen:0,bestDrift:0,totalDrift:0,
   energy:45,boost:false,boostLock:false,draft:0,gear:1,rpm:.13,gForce:0,pitch:0,hit:0,shake:0,cool:0,pad:0,offroad:false,brake:false,throttle:0,combo:0};
 let rivals=trial?[]:drivers.map((name,i)=>({
  name,d:-5-i*7,x:i%2===0?-3.1:3.1,v:0,i,heading:0,lastX:0,brake:false,boost:false,finish:0,avoid:0,cd:0,top:(69-i*2)*(pro?1.108:1),corner:(28.5-i*1.7)*(pro?1.36:1)
 }));
 const run={track,p,rivals,pads,trial,pro,place:rivals.length+1,clock:0,lapStart:0,lap:1,times:[],done:false,ghostData:[],laps:2,passes:0,hits:0,boosts:0};
 function shift(g){if(g<1||g>6||g===p.gear)return;p.gear=g;notify('shift')}
 function impact(power){
  if(p.cool>0)return;
  p.cool=.48;p.shake=.4+power*.64;p.hit=.26+power*.54;
  notify('hit',power);run.hits++;
 }
 function ai(bot,dt){
  let n=track.sample(bot.d),safe=bot.top;
  for(let j=0;j<=7;j++){
   let delta=j*16,curve=abs(track.sample(bot.d+delta).k);
   safe=min(safe,sqrt(bot.corner/max(.0007,curve)+delta*24));
  }
  let ahead=track.sample(bot.d+25),desired=clamp(ahead.k*262,-3.65,3.65)+2.3*sin(bot.d*.013+2.4*bot.i)+.65*cos(bot.d*.044);
  if(bot.d<55)desired=(bot.i%2?-1:1)*-3.1;
  let block=Infinity;
  for(let a of [p,...rivals]){
   if(a===bot)continue;
   let dist=a.d-bot.d,dx=bot.x-a.x;
   if(dist>0&&dist<32&&dist<block&&abs(dx)<2.65){
    block=dist;let side=abs(dx)>.25?Math.sign(dx):a.x>.1?-1:1;
    if(abs(a.x+side*3.2)>7)side=-side;
    desired=a.x+side*3.2;
    if(dist<8.7&&abs(dx)<1.95)safe=min(safe,max(0,a.v-3));
   }
   if(dist<3&&dist>-3.7&&abs(dx)<2.38)desired=bot.x+Math.sign(dx||1)*2;
  }
  bot.cd=max(0,bot.cd-dt);
  bot.boost=bot.d>75&&safe>bot.top*.98&&sin(bot.d*.019+bot.i*13)>.87;
  if(bot.boost)safe+=6;
  bot.brake=(bot.v-safe)>1.5;
  bot.v=clamp(bot.v+clamp((safe-bot.v)*3,-16.8,(bot.boost?15:11.85-bot.i*.42)*(1-.62*pow(bot.v/bot.top,2)))*dt,0,83);
  let dx=clamp((desired-bot.x)*2.14,-5.8,5.8)*min(1,bot.v/16);
  bot.x=clamp(bot.x+dx*dt,-7,7);bot.heading=damp(bot.heading,atan2(dx,bot.v+4),5,dt);
  bot.d+=bot.v*dt/max(.86,1-bot.x*n.k);
  if(!bot.finish&&bot.d>=L*run.laps)bot.finish=run.clock;
 }
 function endSlide(){
  if(p.driftLen>=8){
   notify('drift',round(p.driftLen));p.bestDrift=max(p.bestDrift,p.driftLen);
  }
  p.driftLen=0;p.drifting=false;
 }
 function tick(dt,input){
  if(run.done)return;
  run.clock+=dt;p.cool=max(0,p.cool-dt);p.hit=max(0,p.hit-dt*1.74);p.shake*=exp(-dt*5.45);
  const n=track.sample(p.d),k=n.k,v=p.v;
  const steer=input.steer,brake=input.brake,gas=input.gas;
  p.steer=damp(p.steer,steer,steer===0?11.6:8.1,dt);
  const hand=input.hand&&v>10;
  if(hand&&abs(p.steer)>.15&&!p.drifting&&v>13){p.drifting=true;p.driftLen=0;p.combo=0}
  if(p.drifting)p.combo+=dt;
  const slideGoal=p.drifting&&hand?Math.sign(p.steer||p.slide||1)*(.16+abs(p.steer)*.355):0;
  p.slide=damp(p.slide,slideGoal,p.steer*p.slide<0?7.8:hand?5.86:3.9,dt);
  if(p.drifting&&(v<9||(!hand&&abs(p.slide)<.07)))endSlide();
  let slip=clamp(abs(p.slide)*2.7,0,1);
  p.slip=slip;
  if(!input.boost)p.boostLock=false;
  let boosting=input.boost&&!p.boostLock&&p.energy>(p.boost?0:3)&&v>4&&brake<.2;
  if(boosting&&!p.boost){notify('nitro');run.boosts++}
  p.boost=boosting;
  if(p.boost){p.energy=max(0,p.energy-29*dt);if(!p.energy)p.boostLock=true}
  p.pad=max(0,p.pad-dt);
  if(p.drifting&&slip>.23&&p.cool<=0){
   let d=v*dt;p.driftLen+=d;p.totalDrift+=d;
   p.energy=min(100,p.energy+slip*dt*(14+min(10,p.combo*4)));
  }
  if(p.draft>.05&&!p.boost)p.energy=min(100,p.energy+dt*p.draft*8.8);
  if(p.gear<6&&v>ratios[p.gear]*.97)shift(p.gear+1);
  else if(p.gear>1&&v<ratios[p.gear-1]*.84)shift(p.gear-1);
  p.rpm=damp(p.rpm,clamp(.14+.85*v/ratios[p.gear]+slip*.17+gas*.068,.12,1),14,dt);
  let edge=abs(p.x)>7.89;p.offroad=edge;p.brake=brake>.1||hand;p.throttle=gas;
  let acc=gas*(13.9-.00169*v*v)-.96-.00077*v*v-6.4*n.hill-brake*24.2-(hand?5.85:0)-edge*9.2-abs(p.steer)*1.2+p.draft*2.5;
  if(boosting)acc+=18.8;
  if(p.pad>0)acc+=9.9;
  if(v>74&&!boosting&&p.pad<=0)acc-=8.65;
  p.v=clamp(v+acc*dt,0,91);
  let maxGrip=(pro?24:30.2)+slip*(pro?16:11.6)+brake*2.1;
  let yaw=clamp(1.27-.006*v,.65,1.28);
  let turn=min(v*.056,yaw,maxGrip/max(v,1));
  // Heading is velocity relative to the track tangent. Banking and lateral offsets affect the local radius.
  let roadTurn=v*k/max(.74,1-k*p.x);
  let tendency=clamp(roadTurn*(pro?.24:.46),-.28,.28);
  let demand=p.steer*turn+(hand?p.slide*.27:p.slide*.14)+tendency;
  p.yaw=damp(p.yaw,demand,slip>.25?6.92:11.6,dt);
  let resistance=(1.78+.0205*v)*(1-slip*.45);
  p.heading=clamp(p.heading+(p.yaw-roadTurn-p.heading*resistance)*dt,-.81,.81);
  let moveX=sin(p.heading)*v;
  p.x+=dt*moveX;
  p.gForce=damp(p.gForce,clamp(p.yaw*v/28,-1,1),5.8,dt);
  p.pitch=damp(p.pitch,clamp(acc/33,-.8,.8),5,dt);
  let before=p.d;
  p.d+=cos(p.heading)*v*dt/max(.74,1-k*p.x);
  let draft=0;
  for(let a of rivals){
   ai(a,dt);
   let delta=mod(a.d-p.d+L*.5,L)-L*.5,dx=p.x-a.x;
   if(delta>4.55&&delta<33&&abs(dx)<2.1&&v>17)draft=max(draft,(1-abs(dx)/2.16)*min(1,(33-delta)*.1));
   if(abs(delta)<4.38&&abs(dx)<2.07&&v+a.v>2){
    if(abs(delta)>3.36&&abs(dx)<1.82){
     let front=delta>0,closing=front?p.v-a.v:a.v-p.v;
     if(closing>0){
      if(front){p.v=max(2,p.v-closing*.61);a.v+=closing*.26}
      else{p.v+=closing*.26;a.v=max(2,a.v-closing*.66)}
      if(closing>3.8)impact(clamp(closing/34,.22,.75));
     }
     if(front)p.d-=4.38-delta;
     else a.d-=4.38+delta;
    }else{
     let amt=2.074-abs(dx),sign=Math.sign(dx||1);
     p.x+=amt*sign*.48;a.x-=amt*sign*.52;
     if(moveX*sign<-1.8){p.heading*=.34;p.v*=.977;impact(.26)}
    }
   }
  }
  p.draft=damp(p.draft,draft,5,dt);
  let wall=8.56-abs(sin(p.heading+p.slide))*1.05;
  if(abs(p.x)>wall){
   let side=Math.sign(p.x);p.x=wall*side;
   if(p.heading*side>0){
    let force=clamp(abs(moveX)/17,.1,1);
    if(p.cool<=0&&v>4){p.v*=.89-.239*force;impact(force)}
    else p.v=max(0,p.v-dt*14);
    p.heading=-side*(.048+force*.104);p.yaw*=-.13;p.slide*=.36;
    if(p.drifting)endSlide();
   }
  }
  for(let pad of pads){
   pad.lit=max(0,pad.lit-dt);
   let delta=mod(pad.s-before,L);
   if(delta<=p.d-before&&abs(p.x-pad.x)<2.42){
    p.energy=min(100,p.energy+22);p.pad=.52;pad.lit=.69;notify('pad');
   }
  }
  let place=1+rivals.filter(r=>r.d>p.d).length;
  if(place<run.place&&run.clock>1.65){notify('pass',place);run.passes++}
  run.place=place;
  if(trial){
   let time=run.clock-run.lapStart;
   if(run.ghostData.length*.05<=time){
    run.ghostData.push([round((p.d-(run.lap-1)*L)*100),round(p.x*100),round((p.heading+p.slide)*1000)]);
   }
  }
  if(p.d>=run.lap*L){
   const cross=run.clock-(p.d-run.lap*L)/max(1,p.v);
   run.times.push(cross-run.lapStart);run.lapStart=cross;
   if(run.lap>=run.laps){
    run.done=true;run.clock=cross;
    if(p.drifting)endSlide();notify('finish');
   }else{
    run.lap++;notify('lap');run.ghostData=[];
   }
  }
 }
 run.tick=tick;return run;
}
