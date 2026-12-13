// Neon Port. The waterfront is laid out in small districts with open channels between them.
function buildCity(track,scene){
  const T=THREE, {sin,cos,hypot,sqrt,max,min,floor,round,abs}=Math;
  let seed=975301;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const pick=arr=>arr[floor(rand()*arr.length)];
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#000';ctx.fillRect(0,0,1024,1024);
  // Ribbons of offices, with occasional shared meeting rooms and unlit floors.
  for(let y=0;y<64;y++){
    const blues=['#95e0ff','#729bf3','#8a76e2','#5dccfa','#92a7f5','#62b8f8'];
    const pinks=['#ffbc9e','#ff91be','#f17dbd','#de82fd','#c596ff','#7bb9ff'];
    const mood=rand()<.64?blues:pinks,occupancy=rand()<.25?.035:.19+rand()*.5;
    for(let x=0;x<64;){
      const span=min(rand()<.72?1:rand()<.8?2:4,64-x),lit=rand()<occupancy;
      const rgb=lit?(rand()<.11?'#ffdeac':pick(mood)):'#524eac';
      const brightness=lit?.38+.62*rand():rand()*.18;
      for(let j=x;j<x+span;j++){
        ctx.fillStyle=rgb;
        ctx.globalAlpha=brightness*.22;
        ctx.fillRect(j*16,16*y+1,16,13);
        ctx.globalAlpha=brightness;
        ctx.fillRect(j*16+2,16*y+3,12,8);
      }
      x+=span;
    }
  }
  const pattern=new T.CanvasTexture(canvas);
  pattern.wrapS=pattern.wrapT=T.RepeatWrapping;
  const xyz=[],uv=[],attrs=[],neon=[],indices=[],beacons=[];
  const tint=['#ff368c','#ff52ab','#33defd','#35f4ec','#a474ff','#ffa76a','#767dff','#f576fe'];
  const toRGB=str=>new T.Color(str).convertLinearToSRGB().toArray();
  const lots=[];
  const points=[];
  for(let s=0;s<track.length;s+=5)points.push(track.sample(s));
  const trackDist=(x,z)=>{
    let d=1e9;
    for(const p of points)d=min(d,(p.x-x)**2+(p.z-z)**2);
    return sqrt(d);
  };
  // Reserve room for each building's outermost platform as well as the route.
  function place(x,z,w,d,h,style,color,rot=0,anchor=false){
    const r=hypot(w,d)*.5+3;
    const dist=trackDist(x,z);
    if(dist<r+43||dist>670)return;
    for(const lot of lots)if((lot.x-x)**2+(lot.z-z)**2<(lot.r+r)**2)return;
    if(!anchor){
      if(x<0&&z<x*1.04+105&&z>x*1.04-410){
        if(rand()<.6)return;
        h=min(h,14+abs(x)*.077);
      }
      if(abs(x)<62&&z<-320)h=min(h,22+dist*.062);
      if(dist<80)h=min(h,40+rand()*24);
    }
    if(h<44&&style>4)style=2;
    lots.push({x,z,w,d,h,r,style,color,rot,dist});
  }
  // Hand placed landmarks frame the first straight and the two long viaducts.
  const anchors=[
    [102,-235,29,36,103,6,2],[107,-157,28,31,60,1,1],
    [167,-286,36,37,141,5,1],[196,-193,33,28,69,2,4],
    [-98,-45,28,31,58,3,4],[-134,-267,27,30,63,4,0],
    [-87,-438,29,27,71,1,2],[-134,-491,36,36,115,5,0],
    [79,-544,29,25,83,1,3],[137,-591,35,33,114,6,7],
    [445,-490,33,36,121,6,1],[522,-523,32,31,87,3,4],
    [469,-807,42,40,133,5,0],[791,-370,33,35,113,3,2],
    [884,-329,44,39,154,6,0],[1153,-146,41,38,130,4,3],
    [676,-95,28,28,98,5,1],[598,-99,29,34,82,1,2],
    [568,311,40,38,124,6,3],[390,260,33,36,116,5,0],
    [125,344,31,34,120,3,7],[-176,162,36,36,125,5,3]
  ];
  for(const a of anchors)place(...a,0,true);
  const districts=[
    [188,-217,166,108],[128,79,123,65],[-201,100,180,100],
    [-112,-514,151,113],[160,-648,184,108],[452,-804,191,137],
    [525,-513,126,92],[892,-382,193,133],[1107,-561,171,118],
    [1220,-74,194,145],[713,-99,121,67],[585,348,180,109],
    [205,405,202,115],[-267,317,161,121],[993,223,173,125],
    [290,-96,135,67],[978,455,184,130]
  ];
  for(const [x,z,rise,high] of districts){
    const rot=pick([0,0,-.23,.22,.44]);
    for(let i=0;i<90;i++){
      const rad=sqrt(rand()),theta=rand()*6.28318,sz=15+rand()*15;
      const h=16+(.45+rand()*.68)*(1-.77*rad)*high;
      place(x+cos(theta)*rad*rise,z+sin(theta)*rad*rise,sz,sz*(.75+rand()*.45),h,
        pick([0,0,0,1,1,2,2,3,4,5,6]),floor(rand()*8),rot);
    }
  }
  const [x0,x1,z0,z1]=track.bounds;
  for(let i=0;i<2200&&lots.length<790;i++){
    const x=x0-610+rand()*(x1-x0+1220),z=z0-610+rand()*(z1-z0+1220);
    const dist=trackDist(x,z);
    if(dist<280||dist>650)continue;
    let h=21+rand()**1.6*94+27*sin(x*.013)*cos(z*.017);
    place(x,z,20+rand()*27,21+rand()*21,max(11,h),pick([0,0,0,1,2,3]),floor(rand()*8));
  }
  function vertex(p,u,v,w,h,k,shade,rgb){
    xyz.push(...p);uv.push(u,v);attrs.push(w,h,k,shade);neon.push(...rgb);
  }
  for(const lot of lots){
    const {x,z,w,d,h,style,color,rot,dist}=lot;
    const c=cos(rot),s=sin(rot),rgb=toRGB(tint[color]),offset=rand()*.95;
    const pt=(a,y,b)=>[x+a*c-b*s,y,z+a*s+b*c];
    function block(width,depth,y,top,kind=0,cut=0,tilt=0,scale=1){
      let X=width/2,Z=depth/2;
      const plan=cut?
        [[-X+cut,Z],[X-cut,Z],[X,Z-cut],[X,-Z+cut],[X-cut,-Z],[-X+cut,-Z],[-X,-Z+cut],[-X,Z-cut]]:
        [[-X,Z],[X,Z],[X,-Z],[-X,-Z]];
      const lo=plan.map(([a,b])=>pt(a,y,b));
      const hi=plan.map(([a,b])=>pt(a*scale,top+tilt*a/width,b*scale));
      for(let i=0;i<plan.length;i++){
        const j=(i+1)%plan.length;
        const dx=hi[j][0]-hi[i][0],dz=hi[j][2]-hi[i][2],w0=hypot(dx,dz);
        const shade=.52+.45*abs(dx)/max(w0,.1),k=kind+offset;
        const a=xyz.length/3;
        vertex(lo[i],0,hi[i][1]-y,w0,top-y,k,shade,rgb);
        vertex(lo[j],w0,hi[j][1]-y,w0,top-y,k,shade,rgb);
        vertex(hi[j],w0,0,w0,top-y,k,shade,rgb);
        vertex(hi[i],0,0,w0,top-y,k,shade,rgb);
        indices.push(a,a+1,a+2,a,a+2,a+3);
      }
      const start=xyz.length/3;
      for(const p of hi)vertex(p,0,0,1,1,8.1,.84,rgb);
      for(let j=1;j<hi.length-1;j++)indices.push(start,start+j,start+j+1);
    }
    const radius=min(w,d);
    let tip=h;
    if(dist<285)block(w+3.8,d+3.8,-2,2.6,9);
    if(style===5){
      block(w,d,0,h*.68,1,radius*.15);
      block(w*.8,d*.8,h*.68,h*.84,3,radius*.12);
      block(w*.62,d*.62,h*.84,h*.96,1,radius*.1);
      block(w*.44,d*.44,h*.96,h*1.04,7,0,0,.5);
      block(1.14,1.14,h*1.04,h*1.21,7);
      tip=h*1.21;
    }else if(style===6){
      block(w,d,0,h*.76,4,radius*.24);
      block(w*.89,d*.89,h*.76,h*.92,2,radius*.22);
      block(w*.99,d*.99,h*.92,h,3,radius*.24);
      block(w*.47,d*.47,h,h+4.6,9);
      block(1.7,1.7,h+4.6,h+18,7);
      tip=h+18;
    }else if(style===4){
      block(w,d,0,h,4,radius*.095,h*.18);
    }else{
      block(w,d,0,h,style,style===3?radius*.23:0);
      if(dist<305&&rand()<.48){
        block(w*.65,d*.62,h,h+4.6,9);
        if(h>42&&rand()<.55){
          block(.76,.76,h+4.6,h+14,7);
          tip=h+14;
        }
      }
    }
    if(tip>h&&dist<410)beacons.push(x,tip+.22,z);
  }
  const geo=new T.BufferGeometry();
  function set(name,data,n){geo.setAttribute(name,new T.Float32BufferAttribute(data,n));}
  set('position',xyz,3);set('uv',uv,2);set('info',attrs,4);set('tint',neon,3);geo.setIndex(indices);
  const mat=new T.ShaderMaterial({
    uniforms:{offices:{value:pattern}},
    vertexShader:`
      attribute vec4 info;
      attribute vec3 tint;
      varying vec4 face;
      varying vec3 neon,eye;
      varying vec2 loc;
      void main(){
        loc=uv;face=info;neon=tint;
        vec4 pos=modelViewMatrix*vec4(position,1.);
        eye=pos.xyz;gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader:`
      uniform sampler2D offices;
      varying vec4 face;
      varying vec3 neon,eye;
      varying vec2 loc;
      float line(float d,float w){
        return (1.-smoothstep(w*.57,w,d))*.92+.45*exp(-d*.97);
      }
      void main(){
        float dist=length(eye);
        float code=floor(face.z),k=fract(face.z);
        vec2 size=face.xy;
        float x=loc.x,y=loc.y,edge=min(x,size.x-x);
        float rise=clamp(1.-y/size.y,0.,1.);
        vec3 dark=mix(vec3(.029,.035,.128),vec3(.134,.062,.231),k);
        vec3 base=(dark+.053*neon*rise)*face.w;
        vec3 col=base;
        if(code<6.){
          vec2 pitch=vec2(2.05+1.21*k,3.5);
          vec2 panes=max(vec2(1.),floor(size/pitch));
          vec2 tc=vec2(x,y)*panes/size;
          vec3 windows=texture2D(offices,(tc+floor(vec2(k,k*k)*57.))/64.).rgb;
          vec3 lit=windows*mix(vec3(1.),vec3(.54)+neon*.89,.56);
          col+=lit*face.w*(.61+.36*k)*smoothstep(.15,1.5,edge);
          float beam=0.;
          if(code==1.||code==4.)beam=line(abs(edge-1.05),.46);
          if(code==2.)beam=line(abs(x-size.x*.47),1.08)+line(abs(x-size.x*.62),.27);
          if(code==3.){
            float bands=abs(mod(y+2.9,7.)-3.5);
            beam=line(bands,.41)*.91;
          }
          if(code>0.||k>.72)beam=max(beam,line(abs(y-.87),.74));
          if(code==4.)beam=max(beam,line(abs(y-3.),.38));
          col+=neon*beam+vec3(.08)*beam*beam;
        }else if(code==7.)col=neon*.83+vec3(.16);
        else if(code==9.)col+=neon*.62*line(abs(y-.93),.37);
        float haze=smoothstep(44.,632.,dist);
        vec3 violet=mix(vec3(.244,.092,.355),vec3(.39,.132,.391),smoothstep(340.,747.,dist));
        col=mix(col,violet,haze*.966);
        gl_FragColor=vec4(col,1.);
      }`
  });
  const skyline=new T.Mesh(geo,mat);
  skyline.name='Neon Port skyline';
  scene.add(skyline);
  if(beacons.length){
    const lamps=new T.BufferGeometry();
    lamps.setAttribute('position',new T.Float32BufferAttribute(beacons,3));
    const signal=new T.Points(lamps,new T.ShaderMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      vertexShader:`
        varying float fade;
        void main(){
          vec4 eye=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*eye;
          gl_PointSize=clamp(2900./-eye.z,3.,29.);
          fade=1.-smoothstep(170.,550.,length(eye.xyz));
        }`,
      fragmentShader:`
        varying float fade;
        void main(){
          vec2 p=gl_PointCoord-.5;float r=dot(p,p);
          gl_FragColor=vec4(vec3(1.,.045,.23)+.71*exp(-260.*r),fade*(exp(-19.*r)*.53+exp(-173.*r)));
        }`
    }));
    signal.name='Port obstruction lights';scene.add(signal);
  }
}
