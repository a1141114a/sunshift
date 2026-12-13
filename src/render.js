function disposeTree(group){
 if(!group)return;
 const textures=new Set();
 group.traverse(o=>{
  o.geometry?.dispose();
  if(o.material){
   if(o.material.map)textures.add(o.material.map);
   if(o.material.uniforms)for(let u of Object.values(o.material.uniforms))if(u.value?.isTexture)textures.add(u.value);
   o.material.dispose();
  }
  if(o.shadow)o.shadow.dispose();
 });
 for(let tex of textures)if(![makeCar.halo,makeCar.ao,makeCar.plate].includes(tex))tex.dispose();
 group.removeFromParent();
}
function placeCar(car,track,d,x,yaw,roll=0,tilt=0){
 let n=track.sample(d);
 car.position.copy(offset(n,x,.03+abs(tilt)*.9));
 car.rotation.set(n.hill*cos(yaw)-n.bank*sin(yaw)+tilt,-n.a-yaw,n.bank*cos(yaw)+n.hill*sin(yaw)+roll,'YXZ');
 return n;
}
function makeEffects(scene,track){
 let group=new T.Group();scene.add(group);
 let pads=[];
 for(let [s,x] of padPatterns[track.idx]){
  let g=new T.Group();group.add(g);
  let vs=[],cs=[];
  const tri=(a,b,c,col)=>{for(let v of [a,b,c]){vs.push(v.x,v.y,v.z);cs.push(...new T.Color(col).toArray())}};
  function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
  function point(u,v,h=.043){return track.pt(s+v,x+u,h)}
  for(let i=-4;i<4;i++){
   quad(point(-2,i,.024),point(2,i,.024),point(2,i+1,.024),point(-2,i+1,.024),0x096579);
   for(let a of [-1,1])quad(point(1.83*a,i),point(2*a,i),point(2*a,i+1),point(1.83*a,i+1),0x1dffff);
  }
  for(let i of [-3.5,-1,.95])for(let a of [-1,1]){
   quad(point(a*1.45,i),point(a*1.45,i+.86),point(0,i+2.2),point(0,i+1.34),i<0?0x39fff4:0xd0ffff);
  }
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setAttribute('color',new T.Float32BufferAttribute(cs,3));
  let mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));g.add(mesh);pads.push(mesh);
 }
 const smokeCanvas=document.createElement('canvas');smokeCanvas.width=smokeCanvas.height=64;
 const context=smokeCanvas.getContext('2d'),gr=context.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'#ffffff');gr.addColorStop(.36,'#ffffff9b');gr.addColorStop(1,'#ffffff00');context.fillStyle=gr;context.fillRect(0,0,64,64);
 const smokeTex=new T.CanvasTexture(smokeCanvas),dots=[];
 for(let i=0;i<46;i++){
  let sprite=new T.Sprite(new T.SpriteMaterial({map:smokeTex,transparent:true,depthWrite:false,fog:false}));
  sprite.visible=false;group.add(sprite);
  dots.push({sprite,life:0,v:new V(),spark:false});
 }
 const markArray=new Float32Array(2*6*3*200),markGeo=new T.BufferGeometry(),markPos=new T.BufferAttribute(markArray,3).setUsage(T.DynamicDrawUsage);
 markGeo.setAttribute('position',markPos);
 const trail=new T.Mesh(markGeo,new T.MeshBasicMaterial({color:0x160f27,depthWrite:false,transparent:true,opacity:.63,side:T.DoubleSide}));trail.frustumCulled=false;group.add(trail);
 let pointer=0,markPointer=0,lastWheel=null;
 function emit(pos,spark){
  const q=dots[(pointer++)%dots.length];q.life=1;q.spark=spark;q.sprite.visible=true;
  q.sprite.material.color.set(spark?0xffbe39:0xe2ebff);
  q.sprite.position.copy(pos);
  q.v.set(Math.random()-.5,Math.random()*.79+.29,Math.random()-.5).multiplyScalar(spark?8:1.7);
 }
 function sparks(car){for(let i=0;i<14;i++)emit(car.localToWorld(new V(Math.random()*2-1,.36,Math.random()*3.5-1.8)),true)}
 function clear(){lastWheel=null;markArray.fill(0);markPos.needsUpdate=true;for(let d of dots){d.life=0;d.sprite.visible=false}}
 function update(run,car,dt,t){
  const p=run.p;
  for(let i=0;i<pads.length;i++)pads[i].material.color.setScalar(run.pads[i].lit>0?2.5:.94+sin(6*t+i)*.17);
  if((p.slip>.22||p.brake&&p.v>37||p.offroad&&p.v>14)&&p.v>4){
   car.updateMatrixWorld();
   const wheels=[];
   for(let x of [-.857,.857]){
    let pos=car.localToWorld(new V(x,.095,1.38));
    if(p.slip>.17||p.offroad||Math.random()>.73)emit(pos,false);
    wheels.push([car.localToWorld(new V(x-.105,.052,1.39)),car.localToWorld(new V(x+.105,.052,1.39))]);
   }
   if(lastWheel&&wheels[0][0].distanceTo(lastWheel[0][0])<8){
    let index=(markPointer++%200)*36;
    for(let i=0;i<2;i++){
     let [a,b]=lastWheel[i],[c,d]=wheels[i];for(let vertex of [a,b,d,a,d,c]){vertex.toArray(markArray,index);index+=3}
    }
    markPos.needsUpdate=true;
   }
   lastWheel=wheels;
  }else lastWheel=null;
  for(let q of dots)if(q.life>0){
   q.life-=dt*(q.spark?2.26:1.51);q.sprite.visible=q.life>0;
   q.sprite.position.addScaledVector(q.v,dt);if(q.spark)q.v.y-=dt*14;
   q.sprite.scale.setScalar(q.spark?.18:2.14-1.56*q.life);
   q.sprite.material.opacity=max(0,q.life)*(q.spark?1:.48);
  }
 }
 return {update,clear,sparks};
}
function makeRenderer(){
 const canvas=document.getElementById('view');
 let renderer;
 try{renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}catch(e){
  document.getElementById('load').textContent='无法开启 3D 图形。请用支持 WebGL 2 的浏览器打开，并启用硬件加速。';throw e
 }
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const camera=new T.PerspectiveCamera(53,innerWidth/innerHeight,.13,1440);
 let scene,track,updateWorld,car,bots=[],fx,ghost=null,camYaw=0,camBoost=0,w=0,h=0,ratio=1,quality=1,frames=0,stamp=0;
 function resize(){
  w=innerWidth;h=innerHeight;
  ratio=min(1.7,devicePixelRatio,sqrt(2450000/(w*h)))*quality;
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
 }
 resize();
 function paint(paintIndex){
  disposeTree(car);car=makeCar(playerColors[paintIndex],0,true,track.idx);scene.add(car)
 }
 function select(next,paintIndex){
  if(scene){disposeTree(scene);renderer.renderLists.dispose()}
  scene=new T.Scene();track=next;updateWorld=makeWorld(track,scene);
  car=null;paint(paintIndex);bots=[];ghost=null;
  fx=makeEffects(scene,track);
 }
 function start(run,paintIndex,ghostAvailable){
  for(let bot of bots)disposeTree(bot);
  bots=run.rivals.map((b,i)=>{
   const paint=playerColors[(i+1+paintIndex)%playerColors.length],c=makeCar(paint,1+i%3,false,track.idx);
   scene.add(c);return c;
  });
  disposeTree(ghost);ghost=null;
  if(run.trial){
   ghost=makeCar(0x40e4f9,1,false,track.idx);
   ghost.traverse(o=>{if(o.material){o.material.transparent=true;o.material.depthWrite=false;o.material.opacity=.32;o.material.forceSinglePass=true}});
   ghost.visible=ghostAvailable;scene.add(ghost);
  }
  groupView(false);fx.clear();camYaw=0;camBoost=0;
 }
 function groupView(menu){for(let b of bots)b.visible=!menu;if(ghost)ghost.visible=false;if(menu)fx.clear()}
 function draw(t,p){
  updateWorld(camera,p,t);renderer.render(scene,camera);
 }
 function showroom(t){
  const d=track.idx===0?51:track.idx===1?47:82;
  const n=placeCar(car,track,d,0,0);
  car.userData.animate(0,0,-.13,false,false,t);car.visible=true;
  const p=car.position,portrait=w/h<.88;
  let a=.655+.065*sin(t*.195),r=6.2+.13*cos(t*.25);
  let pos=new V(sin(a)*r,1.58+.12*sin(t*.32),cos(a)*r);
  pos.applyEuler(new T.Euler(n.hill,-n.a,n.bank,'YXZ'));camera.position.copy(p).add(pos);
  camera.up.set(0,1,0);camera.lookAt(p.clone().add(new V(0,1.03,0)));
  camera.fov=portrait?2*Math.atan(.49/(w/h))*180/Math.PI:2*Math.atan(max(.411,.691/(w/h)))*180/Math.PI;
  camera.setViewOffset(w,h,-w*(portrait?0:.192),h*(portrait?.114:-.074),w,h);
  draw(t,p);
 }
 function race(run,dt,t,view,reverse,ghostData,counting,finished){
  camera.clearViewOffset();
  const p=run.p;
  let n=placeCar(car,track,p.d,p.x,p.heading+p.slide,-p.gForce*.031,p.pitch*.021);
  car.userData.animate(dt,p.v,p.steer,p.brake||counting,p.boost||p.pad>.1,t);
  for(let i=0;i<bots.length;i++){
   let bot=bots[i],a=run.rivals[i];bot.visible=abs(mod(a.d-p.d+track.length*.5,track.length)-track.length*.5)<475;
   if(bot.visible){
    let f=placeCar(bot,track,a.d,a.x,a.heading);
    bot.userData.animate(dt,a.v,clamp(f.k*37,-1,1),a.brake,a.boost,t);
   }
  }
  if(ghost){
   let time=(run.clock-run.lapStart)/.05,i=floor(time);
   ghost.visible=false;
   if(ghostData&&ghostData[i+1]){
    const a=ghostData[i],b=ghostData[i+1],l=j=>lerp(a[j],b[j],time-i);
    let s=l(0)*.01,x=l(1)*.01,delta=abs(s-mod(p.d,track.length));
    if(delta<290&&(delta>2.3||abs(x-p.x)>2)){
     ghost.visible=true;
     placeCar(ghost,track,s,x,l(2)*.001);
     ghost.userData.animate(dt,abs(b[0]-a[0])*.2,0,false,false,t);
    }
   }
  }
  if(dt>0)fx.update(run,car,dt,t);
  let vel=p.v/75;
  camBoost=damp(camBoost,p.boost||p.pad>.1?1:0,6,dt);
  camYaw=damp(camYaw,p.heading*.58+p.slide*.225+p.steer*.026,6.9,dt);
  let close=view===1,hood=view===2&&!reverse&&!finished;
  car.visible=!hood;
  let look=track.sample(p.d+clamp(3+p.v*.087,3,10));
  let a=n.a+camYaw+angle(look.a-n.a)*.29+(reverse?Math.PI:0);
  let dist=close?5.31:6.65, ht=close?2.08:3.07;
  dist+=vel*.53+camBoost*.81;
  if(hood){dist=-1.14;ht=1.22;a=n.a+p.heading*.83+p.slide*.52}
  if(finished){dist=6.8;ht=2.0;a=n.a+sin(t*.37)*.55+.3}
  const forward=new V(sin(a),0,-cos(a)),right=new V(cos(a),0,sin(a));
  const center=car.position.clone();
  let slope=n.hill*(reverse?-1:1);
  const shake=(p.shake*.162+(p.offroad?.042:0)+camBoost*.013)*min(1,p.v*.061);
  camera.position.copy(center).addScaledVector(forward,-dist).addScaledVector(right,(Math.random()-.5)*shake);
  camera.position.y+=ht-slope*dist+(Math.random()-.5)*shake;
  let target=center.clone().addScaledVector(forward,hood?18:3.52);
  target.y+=hood?1.03+look.hill*18:(finished?.47:.94)+slope*3.52;
  camera.up.set(0,1,0);camera.lookAt(target);
  camera.rotateZ(-n.bank*.56-p.gForce*.024);
  camera.fov=(finished?46:hood?72:close?59:59)+vel*5.5+camBoost*8.4+max(0,1.25-w/h)*19;
  camera.updateProjectionMatrix();
  draw(t,center);
 }
 function adapt(now){
  if(!stamp){stamp=now;return}
  frames++;
  let elapsed=now-stamp;
  if(elapsed>2350){
   let fps=frames*1000/elapsed;frames=0;stamp=now;
   if(fps<34&&quality>.56){quality=max(.55,quality-.15);resize()}
   else if(fps>56&&quality<1){quality=min(1,quality+.06);resize()}
  }
 }
 return {resize,showroom,select,start,paint,race,groupView,adapt,impact(){fx.sparks(car)}};
}
