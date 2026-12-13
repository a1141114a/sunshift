function makeCar(paint, variant=0, hero=false, courseIdx=0) {
  const T = THREE, car = new T.Group(), trim = 0x171827, rubber = 0x10101a, dark = 0x060712, metal = 0xa7a4ab;
  const base = new T.Color(paint), shade = f=>base.clone().multiplyScalar(f);
  const low=shade(.53), mid=shade(.84), light=base.clone().lerp(new T.Color(0xffc888),.13);
  const bucket=()=>({v:[],c:[]}), body=bucket(), glass=bucket(), lamp=bucket(), rear=bucket(), jet=bucket();
  const rgb=new T.Color();
  function tri(b,c,a,d,e) {
    b.v.push(...a,...d,...e);
    rgb.set(c);
    for(let i=0;i<3;i++) b.c.push(rgb.r,rgb.g,rgb.b);
  }
  function q(b,c,a,d,e,f) {tri(b,c,a,d,e);tri(b,c,a,e,f)}
  function slab(c,x,y,z,w,h,l,b=body) {
    const X=x+w*.5,Y=y+h*.5,Z=z+l*.5;
    x-=w*.5;y-=h*.5;z-=l*.5;
    const a=[x,y,z],d=[X,y,z],e=[X,Y,z],f=[x,Y,z],A=[x,y,Z],D=[X,y,Z],E=[X,Y,Z],F=[x,Y,Z];
    q(b,c,a,d,e,f);q(b,c,A,D,E,F);q(b,c,a,A,F,f);q(b,c,d,D,E,e);q(b,c,a,A,D,d);q(b,c,f,F,E,e);
  }
  function plane(b,c,x,y,z,w,h,inset=0) {
    const a=x-w*.5,d=x+w*.5,f=y-h*.5,t=y+h*.5;
    if(inset) {
      q(b,c,[a+inset,f,z],[d-inset,f,z],[d-inset,t,z],[a+inset,t,z]);
      q(b,c,[a,f+inset,z],[a+inset,f,z],[a+inset,t,z],[a,t-inset,z]);
      q(b,c,[d,f+inset,z],[d-inset,f,z],[d-inset,t,z],[d,t-inset,z]);
    } else q(b,c,[a,f,z],[d,f,z],[d,t,z],[a,t,z]);
  }
  function bake(b,m,p=car) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(b.v,3));
    g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
    g.computeVertexNormals();
    let mesh=new T.Mesh(g,m);
    p.add(mesh);return mesh;
  }
  const unlit=()=>new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  function enamel(pane){
    let m=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:pane?65:45,specular:pane?0x99868a:0x806571});
    m.customProgramCacheKey=()=>(pane?'shift-glass-':'shift-enamel-')+courseIdx;
    m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 N=normal;
        vec3 V=normalize(vViewPosition);
        vec3 R=inverseTransformDirection(reflect(-V,N), viewMatrix);
        float fres=pow(clamp(1.0-dot(N,V),0.0,1.0), 3.0);
        float band=smoothstep(-0.02,0.055,R.y);
        float sun=pow(max(0.,dot(R,normalize(vec3(-.69,.172,-.72)))),18.);
        ${courseIdx===2?`
        vec3 sky=mix(vec3(.86,.064,.39),vec3(.105,.024,.32),smoothstep(.025,.26,R.y));
        sky=mix(sky,vec3(.012,.019,.125),smoothstep(.21,.84,R.y));
        vec3 envGlow=mix(vec3(.02,.009,.064),sky,band)+sun*sun*vec3(.46,.77,1.);
        envGlow+=vec3(.02,.43,.81)*smoothstep(.15,.5,R.x)*exp(-40.*abs(R.y-.042));
        `:courseIdx===1?`
        vec3 sky=mix(vec3(.94,.984,1.),vec3(.062,.458,.86),smoothstep(.04,.47,R.y));
        sky=mix(sky,vec3(.02,.103,.545),smoothstep(.32,.89,R.y));
        vec3 envGlow=mix(vec3(.038,.064,.092),sky,band)+sun*vec3(1.,.85,.58);
        `:`
        vec3 envGlow=mix(vec3(0.038,0.024,0.065),mix(vec3(1.0,0.48,0.24),vec3(.12,.22,.49),smoothstep(.08,.69,R.y)), band);
        envGlow+=sun*vec3(1.,.5,.24);
        `}
        ${pane?`
        outgoingLight=outgoingLight*.5+envGlow*(.38+.46*fres);
        outgoingLight+=smoothstep(.66,.69,R.y)*vec3(.035,.048,.06);
        `:`
        float clearcoat=smoothstep(.08,.38,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));
        outgoingLight+=diffuseColor.rgb*.19+envGlow*(.012+.26*fres+.036*clearcoat);
        `}
        #include <opaque_fragment>
      `);
    };
    return m;
  }
  // Continuous shoulder and sill sections surrounding the four open wheel wells.
  const profile=[
    [-2.24,.84,.51,.48],[-2.11,.954,.596,.542],[-1.77,.98,.708,.593],
    [-1.39,1.006,.745,.65],[-.97,.966,.758,.73],[-.72,.948,.747,.74],
    [.33,.94,.75,.764],[.90,.996,.827,.797],[1.37,1.04,.866,.829],
    [1.79,1.021,.86,.838],[2.12,.999,.845,.823],[2.237,.922,.79,.79]
  ];
  function section(z) {
    let k=1;while(k<profile.length-1&&z>profile[k][0]) k++;
    const a=profile[k-1],b=profile[k],u=(z-a[0])/(b[0]-a[0]);
    return a.map((v,j)=>v+(b[j]-v)*u);
  }
  let zs=profile.map(p=>p[0]);
  for(let z0 of [-1.37,1.37]) for(let j=0;j<=12;j++) zs.push(z0-.386*Math.cos(j*Math.PI/12));
  zs.sort((a,b)=>a-b);
  for(const s of [-1,1]) {
    let prev;
    for(const z of zs) {
      const [,w,y,h]=section(z),r=Math.abs(Math.abs(z)-1.37);
      const skirt=r<=.38601?.327+Math.sqrt(Math.max(0,.386*.386-r*r)):.154;
      const hip=y-.064;
      let p=[
        [0,h,z],[s*w*.675,h+.004,z],[s*w*.83,y-.016,z],[s*w*.951,y,z],
        [s*w,hip,z],[s*(w+.002),Math.max(hip-.086,skirt+.014),z],
        [s*(w-.013),skirt,z],[s*(w-.105),skirt-.018,z],[s*.73,.16,z]
      ];
      if(prev) {
        const scheme=[base,mid,base,light,base,mid,trim,rubber];
        for(let j=0;j<8;j++) q(body,scheme[j],prev[j],prev[j+1],p[j+1],p[j]);
      }
      prev=p;
    }
    for(const z0 of [-1.37,1.37]) {
      const arch=(j,r)=>{
        let a=Math.PI*j/14,z=z0-r*Math.cos(a),y=.327+r*Math.sin(a);
        return [s*(section(z)[1]+.009),y,z];
      };
      for(let j=0;j<14;j++)q(body,j<11?base:mid,arch(j,.368),arch(j,.387),arch(j+1,.387),arch(j+1,.368));
    }
    slab(trim,s*.91,.133,0,.129,.066,1.976);
    slab(base,s*.945,.19,0,.068,.064,1.937);
    const side=(z,y,o=.006)=>[s*(section(z)[1]+o),y,z];
    q(body,low,side(-.92,.24),side(.97,.31),side(.98,.375),side(-.92,.266));
    q(body,trim,side(.45,.3,.012),side(.954,.37,.012),side(.954,.669,.012),side(.662,.625,.012));
    q(body,rubber,side(.672,.346,.015),side(.928,.4,.015),side(.928,.645,.015),side(.726,.58,.015));
    slab(trim,s*.952,.654,.345,.032,.035,.188);
    slab(metal,s*.97,.657,.345,.006,.014,.14);
    slab(trim,s*.94,.825,-.598,.236,.036,.056);
    slab(base,s*1.072,.869,-.604,.179,.103,.138);
    slab(dark,s*1.07,.856,-.529,.165,.079,.02);
    plane(glass,0x38435d,s*1.07,.86,-.517,.135,.052,.012);
  }
  slab(rubber,0,.29,0,1.52,.335,4.40);
  // Panoramic greenhouse, rake, roof rails and rear hatch.
  const cabin=[
    [-1.086,.709,.773,.708,.847],[-.978,.799,.747,.709,.847],
    [-.339,1.23,.639,.722,.858],[-.234,1.265,.638,.733,.858],
    [.472,1.267,.665,.749,.865],[.602,1.244,.674,.752,.869],
    [1.436,.879,.754,.808,.882],[1.57,.825,.769,.803,.889]
  ];
  const pane=0x1b2037;
  for(const s of [-1,1]) {
    let last;
    for(let i=0;i<cabin.length;i++) {
      const [z,h,w,y,r]=cabin[i];
      const p=[[0,h,z],[s*w,h-.009,z],[s*(w+.053),h-.031,z],[s*r,y+.016,z],[s*r,y,z]];
      if(last) {
        let window=i===2||i===6;
        q(window?glass:body,window?pane:base,last[0],last[1],p[1],p[0]);
        q(body,base,last[1],last[2],p[2],p[1]);
        q(i===4||i===2||i===3||i===5?glass:body,i>=6?mid:pane,last[2],last[3],p[3],p[2]);
        q(body,trim,last[3],last[4],p[4],p[3]);
      }
      last=p;
    }
    q(body,trim,[s*.724,1.231,.41],[s*.73,1.22,.52],[s*.874,.766,.54],[s*.871,.766,.43]);
    q(body,base,[s*.711,1.196,-.372],[s*.705,1.211,-.307],[s*.868,.731,-.917],[s*.86,.727,-1.027]);
    const cPanel=(z,y)=>{
      const t=(z-.602)/.834,h=1.213-.389*t;
      const x=.727+.155*t+(h-y)*(y<h?.142/.445:.075/.024)+.006;
      return [s*x,y,z];
    };
    for(let k=0;k<3;k++){
      const z=.725+k*.119;
      q(body,trim,cPanel(z,.845),cPanel(z+.062,.845),cPanel(z-.027,1.043-k*.038),cPanel(z-.084,1.043-k*.038));
    }
  }
  if(variant%3!==1) {
    for(let i=0;i<5;i++){
      let z=.734+i*.147,y=1.245-(z-.602)*.438;
      slab(trim,0,y,z,1.319+i*.026,.021,.072);
    }
  }
  // Bonnet, air ducts and front splitter.
  slab(low,0,.323,-2.195,1.765,.365,.107);
  slab(trim,0,.124,-2.17,1.807,.058,.241);
  plane(body,rubber,0,.262,-2.252,.84,.197,.041);
  for(const s of [-1,1]) {
    plane(body,trim,s*.608,.433,-2.254,.467,.119,.03);
    plane(lamp,0xf6f4ff,s*.608,.445,-2.257,.392,.052,.012);
    plane(lamp,0xff970e,s*.806,.381,-2.26,.056,.027);
    plane(body,rubber,s*.653,.248,-2.252,.266,.105,.024);
    q(body,trim,[s*.262,.658,-1.392],[s*.532,.658,-1.392],[s*.475,.699,-1.206],[s*.22,.699,-1.206]);
  }
  // Truncated tail, sculpted rear bumper and diffuser.
  slab(mid,0,.488,2.174,1.866,.598,.14);
  slab(base,0,.424,2.214,1.876,.176,.116);
  slab(low,0,.31,2.217,1.839,.095,.096);
  slab(trim,0,.183,2.17,1.857,.151,.196);
  slab(dark,0,.124,2.219,1.116,.059,.113);
  for(let j=-3;j<=3;j++)slab(trim,j*.166,.153,2.229,.024,.151,.224);
  plane(body,trim,0,.649,2.25,1.837,.238,.05);
  plane(body,dark,0,.648,2.253,1.781,.197,.041);
  plane(body,low,0,.387,2.275,.57,.229,.026);
  plane(body,dark,0,.389,2.278,.508,.18,.019);
  for(const s of [-1,1]) {
    const lamps=variant%3===1?2:3;
    for(let j=0;j<lamps;j++){
      const w=.657/lamps,xc=s*(.186+w*(j+.5));
      plane(body,0x891333,xc,.648,2.257,w-.008,.151,.021);
      plane(rear,0xff2533,xc,.648,2.259,w-.024,.119,.012);
      plane(rear,0xff8471,xc,.679,2.261,w-.043,.022);
      plane(body,0x470822,xc,.643,2.263,w-.019,.013);
    }
    plane(lamp,0xff8c18,s*.864,.642,2.26,.033,.097,.01);
    plane(lamp,0xe7e3d7,s*.144,.633,2.26,.032,.052,.006);
    plane(body,trim,s*.678,.39,2.279,.342,.068,.021);
    plane(rear,0xf43536,s*.68,.395,2.283,.216,.014);
    const x=s*.727,y=.204;
    const circle=(a,r,z)=>[x+r*Math.cos(a),y+r*Math.sin(a),z];
    for(let i=0;i<16;i++){
      let a=i*Math.PI/8,d=a+Math.PI/8;
      q(body,metal,circle(a,.094,2.336),circle(d,.094,2.336),circle(d,.094,2.251),circle(a,.094,2.251));
      q(body,0xe1c9aa,circle(a,.094,2.336),circle(d,.094,2.336),circle(d,.074,2.336),circle(a,.074,2.336));
      tri(body,dark,[x,y,2.321],circle(a,.074,2.336),circle(d,.074,2.336));
    }
  }
  for(const s of [-1,1]) q(lamp,0xffca72,[s*.08,.693,2.26],[s*.042,.693,2.26],[0,.638,2.26],[0,.609,2.26]);
  if(variant%4!==2){
    const height=variant%4===1?1.153:1.014;
    for(const s of [-1,1]){
      slab(trim,s*.622,(height+.826)*.5,1.924,.041,height-.809,.149);
      slab(trim,s*.974,height,1.982,.032,.142,.333);
      slab(base,s*.99,height+.045,1.982,.013,.03,.32);
    }
    slab(rubber,0,height,1.99,1.975,.06,.225);
    slab(trim,0,height+.018,2.105,1.95,.047,.037);
    plane(rear,0xff342e,0,height+.011,2.125,.469,.019);
  } else slab(trim,0,.861,2.071,1.804,.068,.164);
  bake(body,enamel(false));bake(glass,enamel(true));bake(lamp,unlit());
  const tail=bake(rear,unlit());
  // Alloy wheel geometry is shared between front and rear axles.
  const wheels=[];
  for(let s of [-1,1]){
    let b=bucket(),n=hero?24:16;
    let wheelPt=(a,r,d)=>[s*d,r*Math.cos(a),r*Math.sin(a)];
    const edge=[[.024,-.113],[.282,-.123],[.332,-.099],[.332,.103],[.296,.132],[.249,.138],[.236,.14],[.221,.127],[.221,.079],[0,.079]];
    for(let i=0;i<n;i++) {
      let a=i*Math.PI*2/n,d=a+Math.PI*2/n;
      const colors=[rubber,rubber,0x171522,rubber,0x201e2a,metal,0x676476,trim,0x232230];
      for(let k=0;k<edge.length-1;k++){
        q(b,colors[k],wheelPt(a,...edge[k]),wheelPt(a,...edge[k+1]),wheelPt(d,...edge[k+1]),wheelPt(d,...edge[k]));
      }
      if(hero)tri(b,0x726b73,[s*.082,0,0],wheelPt(a,.164,.082),wheelPt(d,.164,.082));
      tri(b,metal,[s*.138,0,0],wheelPt(a,.073,.138),wheelPt(d,.073,.138));
      tri(b,trim,[s*.141,0,0],wheelPt(a,.038,.141),wheelPt(d,.038,.141));
    }
    let count=variant%2===0?6:9;
    for(let i=0;i<count;i++){
      const a=i*Math.PI*2/count;
      q(b,0xc3bfc2,wheelPt(a-.36,.064,.137),wheelPt(a+.33,.064,.137),wheelPt(a+.218,.231,.131),wheelPt(a-.087,.231,.131));
      q(b,0x827c89,wheelPt(a-.36,.064,.137),wheelPt(a-.087,.231,.131),wheelPt(a-.097,.231,.106),wheelPt(a-.45,.064,.102));
    }
    const pivot=new T.Group(),rim=bake(b,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:12}),pivot);
    pivot.position.set(s*.841,.332,-1.37);car.add(pivot);
    const back=pivot.clone();back.position.set(s*.866,.332,1.37);car.add(back);
    wheels.push([pivot,rim,back.children[0]]);
  }
  // Feathered contact shadow, illuminated plate and soft light bloom.
  function texture(name,w,h,draw){
    if(!makeCar[name]){
      const el=document.createElement('canvas');el.width=w;el.height=h;
      draw(el.getContext('2d'),w,h);
      const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;makeCar[name]=tex;
    }
    return makeCar[name];
  }
  const shadowMap=texture('ao',128,256,(ctx,w,h)=>{
    const image=ctx.createImageData(w,h);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const u=Math.abs(i-w*.5)/(w*.5),v=Math.abs(j-h*.5)/(h*.5);
      const f=Math.hypot(Math.max(0,(u-.49)/.51),Math.max(0,(v-.655)/.345));
      image.data[(j*w+i)*4+3]=Math.max(0,Math.min(215,242*(1-f*f)));
    }
    ctx.putImageData(image,0,0);
  });
  const shadow=new T.Mesh(new T.PlaneGeometry(2.86,5.71),new T.MeshBasicMaterial({map:shadowMap,transparent:true,color:0x140c1e,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
  shadow.position.set(0,.024,.016);shadow.rotation.x=-Math.PI/2;car.add(shadow);
  const plateMap=texture('plate',320,110,(ctx,w,h)=>{
    ctx.fillStyle='#fbefcc';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#202137';ctx.font='900 91px Arial, sans-serif';ctx.textAlign='center';
    ctx.fillText('SHIFT',w/2,h*.82);
    for(let x of [14,w-14])ctx.fillRect(x,47,9,9);
  });
  const plate=new T.Mesh(new T.PlaneGeometry(.447,.152),new T.MeshBasicMaterial({map:plateMap}));plate.position.set(0,.389,2.281);car.add(plate);
  let halo,flame;
  if(hero){
    const haloMap=texture('halo',256,64,(ctx,w,h)=>{
      for(let x of [55,201]){
        let grad=ctx.createRadialGradient(x,32,0,x,32,55);grad.addColorStop(0,'rgba(255,55,21,.62)');grad.addColorStop(.52,'rgba(255,20,5,.25)');grad.addColorStop(1,'rgba(255,12,0,0)');
        ctx.save();ctx.translate(0,16);ctx.scale(1,.5);ctx.fillStyle=grad;ctx.fillRect(0,-32,w,128);ctx.restore();
      }
    });
    halo=new T.Mesh(new T.PlaneGeometry(1.975,.65),new T.MeshBasicMaterial({map:haloMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.62}));
    halo.position.set(0,.655,2.289);car.add(halo);
  }
  for(const x of [-.727,.727]){
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5,d=a+Math.PI/5;
      const at=(r,p,z)=>[x+r*Math.cos(p),.204+r*Math.sin(p),z];
      q(jet,0x66faff,at(.059,a,0),at(.059,d,0),at(.099,d,.192),at(.099,a,.192));
      tri(jet,0x087cff,at(.099,a,.192),at(.099,d,.192),at(0,0,.972));
      tri(jet,0xd9ffff,at(.082,a,.17),at(.082,d,.17),at(0,0,.592));
    }
  }
  const fire=unlit();fire.transparent=true;fire.opacity=.82;fire.depthWrite=false;fire.blending=T.AdditiveBlending;
  flame=bake(jet,fire);flame.position.z=2.326;flame.visible=false;
  let rotation=0;
  car.userData.animate=(dt,speed,steer,brake,boost,time)=>{
    rotation=(rotation-dt*speed/.332)%(Math.PI*2);
    for(const [pivot,rim,back] of wheels) {
      pivot.rotation.y=-.42*steer;
      rim.rotation.x=back.rotation.x=rotation;
    }
    tail.material.color.setScalar(brake?2.8:.88);
    if(halo)halo.material.opacity=brake?1.28:.54;
    flame.visible=!!boost;
    if(boost)flame.scale.z=1+.23*Math.sin(time*49)+.135*Math.sin(time*104);
  };
  return car;
}
