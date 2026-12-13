function addSky(scene,idx){
 const night=idx===2,alpine=idx===1,rand=randomizer(345);
 const sun=new V(-.69,.172,-.72).normalize();
 const noiseArray=new Uint8Array(256*256);
 for(let i=0;i<noiseArray.length;i++)noiseArray[i]=floor(rand()*256);
 const noise=new T.DataTexture(noiseArray,256,256,T.RedFormat);
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.magFilter=noise.minFilter=T.LinearFilter;noise.needsUpdate=true;
 const common={sun:{value:sun},noises:{value:noise},tick:{value:0},mode:{value:idx}};
 const field=`
 varying vec3 rel;
 uniform sampler2D noises;
 uniform float tick,mode;
 uniform vec3 sun;
 float n(vec2 v){return texture2D(noises,v/256.).r;}
 float fractal(vec2 v){return .5*n(v)+.27*n(v*2.17)+.153*n(v*4.2)+.077*n(v*8.35);}
 `;
 const sky=new T.Mesh(new T.SphereGeometry(1160,40,24),new T.ShaderMaterial({
  uniforms:common,side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 rel;void main(){rel=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:field+`
  void main(){
   vec3 d=normalize(rel);
   float a=length(d-sun),h=max(0.,d.y);
   vec3 col,cc;
   float g=exp(-a*3.3);
   if(mode<.5){
    col=mix(vec3(1.,.80,.56),vec3(.98,.445,.425),smoothstep(.015,.26,h));
    col=mix(col,vec3(.335,.215,.578),smoothstep(.15,.61,h));
    col=mix(col,vec3(.074,.085,.315),smoothstep(.46,.93,h));
    col+=vec3(.44,.26,-.015)*g+vec3(.3,.23,.21)*exp(-7.*a);
    cc=mix(vec3(1.,.64,.4),vec3(.37,.218,.514),smoothstep(.05,.54,h))+vec3(.38,.21,.085)*g;
   }else if(mode<1.5){
    col=mix(vec3(.93,.974,1.),vec3(.18,.694,.96),smoothstep(.0,.36,h));
    col=mix(col,vec3(.085,.292,.712),smoothstep(.25,.91,h));
    col+=vec3(.85,.67,.36)*exp(-5.*a);
    cc=vec3(.995,.998,1.);
   }else{
    col=mix(vec3(1.,.262,.519),vec3(.235,.09,.43),smoothstep(0.,.157,h));
    col=mix(col,vec3(.03,.025,.182),smoothstep(.09,.55,h));
    col+=vec3(.22,.32,.42)*exp(-4.*a);
    cc=vec3(.285,.18,.538);
    vec2 starUV=(d.xy+vec2(d.z*.47,d.z*.215))*240.;
    col+=vec3(.99,.92,1.)*step(.98,n(floor(starUV)+.5))*(1.-smoothstep(.03,.222,length(fract(starUV)-.5)))*smoothstep(.12,.4,h);
   }
   float disk=1.-smoothstep(.091,.093,a);
   if(mode<.5){
    col=mix(col,mix(vec3(1.,.85,.38),vec3(1.,1.,.98),smoothstep(.08,.208,h)),disk);
   }else if(mode>1.5)col=mix(col,vec3(.88,.969,1.),disk*.95);
   else col=mix(col,vec3(1.),1.-smoothstep(.046,.05,a));
   vec2 cloud=(d.xz/max(.034,d.y+.03))*vec2(2.3,4.4)+vec2(0.,tick*.033);
   float f=fractal(cloud);
   float cover=smoothstep(.51,.616,f)*smoothstep(.015,.135,h)*(1.-smoothstep(.41,.9,h));
   float highlight=(1.-smoothstep(.55,.615,f))*(mode<.5?.34:.09);
   cc+=vec3(1.,.72,.32)*highlight;
   col=mix(col,cc,cover*(mode>1.5?.3:.74)*(1.-.97*disk));
   col+=.012*(n(gl_FragCoord.xy)-.5);
   gl_FragColor=vec4(col,1.);
  }`
 }));
 sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);
 const sea=new T.Mesh(new T.PlaneGeometry(2230,2230),new T.ShaderMaterial({
  uniforms:common,vertexShader:`varying vec3 rel;void main(){vec4 p=modelMatrix*vec4(position,1.);rel=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:field+`
  void main(){
   vec3 d=normalize(rel);vec2 p=rel.xz+cameraPosition.xz;float dist=length(rel);
   float a=length(normalize(d.xz)-normalize(sun.xz));
   float f=fractal(p*vec2(.37,1.55)+tick*.45);
   float e=fractal(p*vec2(.051,.223)-tick*.22);
   float path=exp(-a*a*27.)*smoothstep(.19,.52,e);
   vec3 col=mix(vec3(.035,.414,.537),vec3(.41,.244,.544),smoothstep(10.,100.,dist));
   vec3 refl=vec3(.982,.592,.48);
   if(mode>.5){ col=vec3(.025,.55,.66);refl=vec3(.668,.956,1.); }
   if(mode>1.5){col=vec3(.045,.058,.274);refl=vec3(.548,.22,.687);}
   col=mix(col,refl,smoothstep(.0,300.,dist)*.75+.38*e);
   col+=.12*(f-.45)+vec3(.105)*smoothstep(.58,.736,f);
   col+=path*(mode<.5?vec3(1.,.53,.06):vec3(.42,.64,.83))*smoothstep(.28,.76,f+.22*path);
   col+=smoothstep(.64,.7,f)*path*.55;
   gl_FragColor=vec4(col,1.);
  }`
 }));
 sea.rotation.x=-Math.PI/2;scene.add(sea);
 let ranges=new T.Group();scene.add(ranges);
 for(let l=0;l<3;l++){
  let N=172-l*26,vs=[],cs=[],base=[['#ec9087','#bd6684','#784b79'],['#aec9e7','#85a3c9','#5876a2'],['#753778','#4b2d72','#251b58']][idx][l];
  let pos=[],c=new T.Color(base),radius=910-l*56;
  for(let i=0;i<N;i++){
   let a=i/N*TAU,x=sin(a),z=-cos(a);
   let gap=(z<0&&x<.12)?(.17+.83*min(1,abs(a-5.49)*1.7)):1;
   let h=(.16+.084*sin(5*a+l)+.036*sin(13*a+2*l)+.033*rand()+.032*sin(25*a)-l*.037)*radius*(alpine?1.66:night?.42:gap);
   if(!alpine && l===2 && z<0 && x<.1)h-=54;
   pos.push(new V(x*radius,h,z*radius));
  }
  for(let i=0;i<N;i++){
   let p=pos[i],q=pos[(i+1)%N],a=p.clone(),b=q.clone();a.y=b.y=-80;a.multiplyScalar(.94);b.multiplyScalar(.94);
   let col=c.clone().multiplyScalar(.86+rand()*.2),bottom=c.clone().multiplyScalar(.55);
   for(let v of [a,p,q,a,q,b]){vs.push(v.x,v.y,v.z);let clr=v.y<0?bottom:col;cs.push(clr.r,clr.g,clr.b)}
   if(alpine && p.y>radius*.21 && q.y>radius*.21){
    let frost=new T.Color(0xdcf2ff);for(let v of [p,q,q.clone().lerp(a,.08+rand()*.27).multiplyScalar(.995)]){vs.push(v.x,v.y,v.z);cs.push(...frost.toArray())}
   }
  }
  let geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(vs,3));geo.setAttribute("color",new T.Float32BufferAttribute(cs,3));
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}));ranges.add(mesh);
 }
 return (cam,t)=>{sky.position.copy(cam.position);ranges.position.set(cam.position.x,0,cam.position.z);sea.position.set(cam.position.x,0,cam.position.z);common.tick.value=t};
}
