function makeWorld(track,scene){
 const {idx,pt,sample,length:len,N,step}=track;
 const night=idx===2,alpine=idx===1,sunset=!night&&!alpine,random=randomizer(15354+idx);
 const sky=addSky(scene,idx), props=makeProps();
 scene.fog=new T.Fog([0xffad8e,0xc7e6ff,0x502063][idx],night?50:66,night?600:615);
 scene.add(new T.HemisphereLight([0xfff3ff,0xffffff,0xa9a3ff][idx],[0xb693bd,0xb5b5dc,0x9454ae][idx],night?1.14:1.96));
 const key=new T.DirectionalLight([0xffd1a0,0xffeed2,0x95caff][idx],night?1.78:2.18);
 key.castShadow=!night;
 Object.assign(key.shadow.camera,{near:1,far:255,left:-49,right:49,top:49,bottom:-49});
 key.shadow.mapSize.set(1536,1536);key.shadow.bias=-.00028;key.shadow.normalBias=.035;key.shadow.radius=2;
 scene.add(key,key.target);
 const lit=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
 flat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),
 asphalt=new T.MeshLambertMaterial({map:makeAsphalt(idx),side:T.DoubleSide});
 const v=new V(),clr=new T.Color(),matrix=new T.Matrix4(),scale=new V(),quat=new T.Quaternion(),up=new V(0,1,0);
 class Batch{
  constructor(mat){this.mat=mat;this.ps=[];this.cs=[];this.uv=[]}
  tri(a,b,c,color){
   this.ps.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
   if(color!=null){clr.set(color);for(let i=0;i<3;i++)this.cs.push(clr.r,clr.g,clr.b)}
  }
  quad(a,b,c,d,color){this.tri(a,b,c,color);this.tri(a,c,d,color)}
  strip(n,m,x1,y1,x2,y2,color){
   this.quad(offset(n,x1,y1),offset(n,x2,y2),offset(m,x2,y2),offset(m,x1,y1),color);
  }
  box(p,yaw,w,h,d,col){
   let c=cos(yaw)*w*.5,s=sin(yaw)*w*.5,j=-sin(yaw)*d*.5,k=cos(yaw)*d*.5;
   let a=new V(p.x-c-j,p.y-h*.5,p.z-s-k),b=new V(p.x+c-j,a.y,p.z+s-k),e=new V(p.x+c+j,a.y,p.z+s+k),f=new V(p.x-c+j,a.y,p.z-s+k);
   let A=a.clone(),B=b.clone(),E=e.clone(),F=f.clone();A.y=B.y=E.y=F.y=a.y+h;
   this.quad(a,b,B,A,col);this.quad(b,e,E,B,col);this.quad(e,f,F,E,col);this.quad(f,a,A,F,col);this.quad(A,B,E,F,col);this.quad(a,b,e,f,col);
  }
  rod(p,q,r,c){
   let d=q.clone().sub(p).normalize(),a=new V().crossVectors(d,abs(d.y)>.96?new V(0,0,1):up).normalize().multiplyScalar(r),b=new V().crossVectors(d,a);
   let vs=[a,b,a.clone().negate(),b.clone().negate()].map(v=>[p.clone().add(v),q.clone().add(v)]);
   for(let i=0;i<4;i++){let j=(i+1)%4;this.quad(vs[i][0],vs[i][1],vs[j][1],vs[j][0],c)}
  }
  prop(name,p,yaw=0,s=1,h=s,z=s){
   matrix.compose(p,quat.setFromAxisAngle(up,-yaw),scale.set(s,h,z));
   for(let child of props[name].children){
    let a=child.geometry.attributes.position,c=child.material.color;
    for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(matrix);this.ps.push(v.x,v.y,v.z);this.cs.push(c.r,c.g,c.b)}
   }
  }
  bake(casts=false){
   if(!this.ps.length)return;
   let geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(this.ps,3));if(this.cs.length)geo.setAttribute('color',new T.Float32BufferAttribute(this.cs,3));if(this.uv.length)geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
   if(!this.mat.isMeshBasicMaterial)geo.computeVertexNormals();
   let mesh=new T.Mesh(geo,this.mat);mesh.castShadow=casts;mesh.receiveShadow=!this.mat.isMeshBasicMaterial;scene.add(mesh);
   return mesh;
  }
 }
 const bridge=s=>sunset&&s>107&&s<426;
 const tube=s=>alpine&&((s>.30*len&&s<.362*len)||(s>.71*len&&s<.752*len))||night&&s>len*.43&&s<len*.496;
 const hot=night?0xff268b:0xff4938,cool=night?0x32efff:0xffffff,side=night?0x313052:0x91909d;
 const gravel=alpine?0xa39a99:0xc9adb0;
 const accent=night?0xff2196:0xffcd34;
 let road,obj,glow;
 const start=new Batch(flat),env=new Batch(lit),gloss=new Batch(flat);
 function chevron(n,x,dir){
  let flip=dir*1.17,sz=1.18;
  function p(rx,h,depth=0){return offset(n,x+rx,h).addScaledVector(new V(-n.dz,0,n.dx),depth)}
  obj.box(p(0,1.95),n.a,sz*2,.0+1.6,.16,0x1d1632);
  for(let j of [-.54,.54]){
   let k=j*flip;
   glow.quad(p(k-.41*flip,2.56,.098),p(k+.07*flip,2.56,.098),p(k+.44*flip,1.95,.098),p(k-.04*flip,1.95,.098),accent);
   glow.quad(p(k-.04*flip,1.95,.098),p(k+.44*flip,1.95,.098),p(k+.07*flip,1.34,.098),p(k-.41*flip,1.34,.098),accent);
  }
  obj.box(p(0,1),n.a,.13,1.1,.14,0x645a70);
 }
 function terrain(s,sg){
  const m=sample(s),u=sg===-1?1:0,water=sg===-1&&sunset;
  let low=water&&s<len*.34;
  let h=low?-4:(3+sin(s*.033)*5+sin(s*.015)*8),high=alpine?32:13;
  if(bridge(s)||night)h=-m.y-8;
  let a=offset(m,9.74*sg,-.29),b=offset(m,sg*(low?14:23),-.32),c=offset(m,sg*(low?21:34),h),d=offset(m,sg*(low?30:49),h+(low?-14:high*(1+.39*sin(s*.057)))),e=offset(m,sg*(low?36:69),-m.y-15);
  if(low){c.y=min(c.y,1);d.y=-7}
  if(bridge(s)||night){b.y=c.y=d.y=e.y=-6}
  return [a,b,c,d,e];
 }
 function addTerrain(s,sg){
  let a=terrain(s,sg),b=terrain(s+step*4,sg),water=s<len*.34&&sg===-1&&sunset;
  let c=water?[0xe6b786,0xbe8282,0x9e6f71,0x65495c]:alpine?[0x779661,0x668557,0x706c7d,0x746775]:[0x78a466,0x719155,0x9d7579,0x87716d];
  for(let j=0;j<4;j++){obj.quad(a[j],b[j],b[j+1],a[j+1],new T.Color(c[j]).multiplyScalar(j===0?1:.84+.25*random()))}
 }
 for(let i=0;i<N;i++){
  if(i%72===0){road=new Batch(asphalt);obj=new Batch(lit);glow=new Batch(flat)}
  const s=i*step,n=sample(s),m=sample(s+step),br=bridge(s),inside=tube(s);
  road.strip(n,m,-9,0,9,0,null);
  let uv=i/N*round(len/30),uv2=(i+1)/N*round(len/30);road.uv.push(0,uv,1,uv,1,uv2,0,uv,1,uv2,0,uv2);
  for(let sg of [-1,1]){
   const rail=sg*9.65,outer=sg*10;
   obj.strip(n,m,sg*9,0,rail,-.055,night?0x494263:gravel);
   obj.strip(n,m,rail,-.26,rail,.27,side);
   obj.strip(n,m,rail,.27,outer,.27,side);
   obj.strip(n,m,outer,.27,outer,-.7,side);
   if(i%5<2&&s>4&&s<len-4)obj.strip(n,m,sg*2.93,.018,sg*3.07,.018,night?0x97baff:0xfff5e2);
   obj.strip(n,m,sg*8.04,.019,sg*8.21,.019,0xfffbee);
   obj.strip(n,m,sg*8.31,.013,sg*9,.013,i%2?0xfff9da:hot);
   if(!inside){
    obj.strip(n,m,rail,.39,rail,.76,br?0xb6342b:night?0x464566:0xb2acb2);
    obj.strip(n,m,rail,.76,outer,.76,br?0xf65234:0xe3ccd0);
    if(night)glow.strip(n,m,rail-.014*sg,.53,rail-.014*sg,.63,sg===1?hot:cool);
    else if(i%3===0)glow.strip(n,sample(s+.42),rail-.02*sg,.49,rail-.02*sg,.66,sg===1?0xff3624:0xffdd66);
    if(i%2===0)obj.box(offset(n,sg*9.87,.49),n.a,.17,.65,.18,0x655e72);
    if(i%5===0&&abs(n.k)>.0058&&sg*n.k<0)chevron(n,sg*10.3,-sg);
   }else{
    obj.strip(n,m,outer,0,outer,4.75,0x393551);obj.strip(n,m,outer,4.75,5*sg,8.75,0x2e2844);obj.strip(n,m,5*sg,8.75,0,8.75,0x17132a);
    glow.strip(n,m,sg*9.92,1.25,sg*9.92,1.52,sg>0?hot:0x31edff);
    if(i%5<3)glow.strip(n,m,sg*6.55,7.4,sg*6.93,7.1,0xffebbd);
    if(i%5===0){
     let o=sample(s+.31);
     glow.strip(n,o,sg*9.95,4.68,sg*5,8.62,cool);glow.strip(n,o,5*sg,8.62,0,8.62,cool);
    }
   }
   if(i%4===0&&!night)addTerrain(s,sg);
   if((night||br)&&i%14===0)obj.box(offset(n,sg*6,-n.y*.52-.58),n.a,1.62,n.y+1,2.8,0x5f5367);
   if(!br&&!inside){
    if(i%18===0&&s>27&&s<len-25&&(!sunset||sg===1)){
     obj.prop('light',offset(n,sg*10.4,-.36),n.a+(sg===1?Math.PI:0));
     if(night)glow.box(offset(n,sg*7.44,8.58),n.a,1.3,.135,.39,0xfafaff);
    }
    if(!night){
     let coast=sunset&&sg<0&&s<len*.34;
     if(alpine){
      if(i%3===0){let q=.73+random()*1.02;obj.prop('pine',offset(n,(15+random()*8)*sg,-.6),random()*TAU,q)}
      if(i%8===0)obj.prop('rock',offset(n,sg*(20+random()*5),-.8),random()*TAU,1+random()*2);
     }else {
      if(i%8===0 && !(coast&&s>52&&s<440)){
       let q=.66+.35*random();
       obj.prop(i%16===0?'palm':'palm2',offset(n,sg*(11.9+random()*(coast?1.5:3)),-.49),n.a+(sg===1?Math.PI:0)+random()*.7,q);
      }
      if(!coast&&abs(n.k)<.008){
       if(i%24===9&&sg>0&&s>48)obj.prop('hotel',offset(n,sg*25,-1.63),n.a+sg*Math.PI/2,.84,.55+random()*.9,.85);
       if(i%14===0&&sg<0)obj.prop('house',offset(n,sg*20.5,-1.13),n.a+sg*Math.PI/2,.96);
      }
      if(coast&&i%9===0&&s>460)obj.prop('rock',offset(n,-23,-n.y-.1),random()*TAU,1.6);
     }
    }
   }
  }
  if(br||night){obj.strip(n,m,-10,-.69,10,-.69,0x4c4660)}
  if(i%72===71||i===N-1){road.bake();obj.bake(true);glow.bake()}
 }
 for(let x=-9;x<9;x+=.6)for(let j=0;j<3;j++){
  start.strip(sample(j*.6),sample((j+1)*.6),x,.024,x+.6,.024,(j+round(x/.6))%2?0xfff5e6:0x161327);
 }
 for(let i=0;i<6;i++){
  let x=i%2===0?-3.1:3.1,d=-5-i*7;
  start.strip(sample(d+2.85),sample(d+3.02),x-1.58,.016,x+1.58,.016,0xeee4d7);
  for(let sg of [-1,1])start.strip(sample(d+1.86),sample(d+3),x+sg*1.42,.016,x+sg*1.58,.016,0xeee4d7);
 }
 start.bake();
 function banner(d){
  const node=sample(d),c=document.createElement('canvas');c.width=1536;c.height=160;
  let ctx=c.getContext('2d');ctx.fillStyle='#180f2b';ctx.fillRect(0,0,1536,160);
  for(let k=0;k<4;k++)for(let i=0;i<38;i++)if((i+k)%2===0&&(i<=7||i>=30)){ctx.fillStyle=night?'#00f7ff':'#fff6df';ctx.fillRect(i*40+8,k*40,40,40)}
  ctx.save();ctx.translate(768,121);ctx.transform(1,0,-.22,1,0,0);ctx.scale(1.26,1);ctx.font='1000 112px Arial';ctx.textAlign='right';ctx.fillStyle='#fff6e0';ctx.fillText('SUN',-36,0);ctx.textAlign='left';ctx.fillStyle='#ffd234';ctx.fillText('SHIFT',-36,0);ctx.restore();
  let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  let plane=new T.Mesh(new T.PlaneGeometry(19.8,2.05),new T.MeshBasicMaterial({map:tex}));
  plane.position.copy(pt(d,0,7.26));plane.rotation.y=-node.a;scene.add(plane);
  for(let sg of [-1,1]){
   env.box(pt(d,sg*10.42,4),node.a,1.12,8.5,1.24,0x212034);gloss.box(pt(d,sg*10.25,4.1),node.a,.29,8.08,1.28,accent);
  }
  env.box(pt(d+0.57,0,7.28),node.a,21.6,2.28,1,0x262034);gloss.box(pt(d,0,6.12),node.a,21,.108,.05,night?cool:0xffbd31)
 }
 banner(0);
 if(sunset){
  for(let sg of [-1,1]){
   for(let s of [171,367]){
    env.box(pt(s,sg*11.1,10),0,2.2,55,3.4,0xd53a30);
    for(let h of [8.7,26.8,35.9])env.box(pt(s,0,h),0,21,1.65,2.4,0xe84331);
    env.box(pt(s,sg*11.1,38),0,2.42,1,3.7,0xff6743);
    gloss.box(pt(s,sg*11.1,38.9),0,.44,.6,.5,0xfffbad);
   }
   let last=null;
   for(let s=107;s<=431;s+=4){
    let h=s<171?lerp(1,37,(s-107)/64):s>367?lerp(37,1,(s-367)/64):6+31*pow((s-269)/98,2);
    let p=pt(s,sg*11.1,h);if(last)env.rod(last,p,.25,0xe83c31);last=p;
    if((s-107)%8===0)env.rod(pt(s,sg*10.62,.25),p,.081,0x9f3140);
   }
  }
  for(let [x,z,q] of [[-129,-40,.72],[-88,-239,.93],[-207,-398,1.4],[-67,112,.96],[-47,-586,.92]])env.prop('yacht',new V(x,0,z),random()*1.1,q);
  for(let [x,z] of [[-150,-310],[-99,236],[842,-570]]){
   env.prop('rock',new V(x,0,z),0,7,3.1,6);env.prop('lighthouse',new V(x,4.1,z),.6,1.32);
  }
  for(let k=0;k<6;k++)env.prop('turbine',new V(-327+sin(k*25)*38,-3,152-168*k),.18+random()*.85,.9+random()*.52);
 }
 if(alpine){
  for(let i=0;i<16;i++){
   let x=i<8?-100-random()*90:916+random()*95,z=281-(i%8)*154;
   env.prop('rock',new V(x,0,z),random()*6,32,30+random()*52,38);
   if(i%2===0)env.prop('turbine',new V(x,49,z),random()-.5,1.1);
  }
 }
 if(night)buildCity(track,scene);
 env.bake(true);gloss.bake();
 return function(camera,p,t){
  sky(camera,t);
  key.position.set(p.x-62,p.y+71,p.z-49);key.target.position.copy(p);
 };
}
