// Hand-built roadside silhouettes. Flat facets are batched once per pigment.
function makeProps(){
  const V=(...v)=>new THREE.Vector3(...v), tau=2*Math.PI;
  const {sin,cos,pow}=Math, materials=new Map();
  let groups;
  function model(name,build){
    groups=new Map();
    const group=new THREE.Group();
    group.name=name;
    build();
    for(const [color,verts] of groups){
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
      geo.computeVertexNormals();
      if(!materials.has(color))materials.set(color,new THREE.MeshLambertMaterial({color,side:THREE.DoubleSide}));
      group.add(new THREE.Mesh(geo,materials.get(color)));
    }
    return group;
  }
  function tri(c,a,b,d){
    if(!groups.has(c))groups.set(c,[]);
    groups.get(c).push(...a,...b,...d);
  }
  function face(c,a,b,d,e){tri(c,a,b,d);tri(c,a,d,e);}
  function box(c,x,y,z,w,h,d){
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,n=z+d/2,f=z-d/2;
    const A=[l,b,n],B=[r,b,n],C=[r,t,n],D=[l,t,n],E=[l,b,f],F=[r,b,f],G=[r,t,f],H=[l,t,f];
    face(c,A,B,C,D);face(c,F,E,H,G);face(c,B,F,G,C);
    face(c,E,A,D,H);face(c,D,C,G,H);face(c,E,F,B,A);
  }
  function band(c,lo,hi,cb,ct){
    for(let i=0;i<lo.length;i++){
      const j=(i+1)%lo.length;
      if(hi[i]!==hi[j])tri(c,lo[i],hi[i],hi[j]);
      if(lo[i]!==lo[j])tri(c,lo[i],hi[j],lo[j]);
      if(cb)tri(c,cb,lo[i],lo[j]);
      if(ct)tri(c,ct,hi[j],hi[i]);
    }
  }
  function rod(c,a,b,r,R=r,n=7,caps=true){
    const A=V(...a),B=V(...b),Y=B.clone().sub(A).normalize();
    const X=V(0,0,1);
    if(Math.abs(Y.z)>.95)X.set(0,1,0);
    X.crossVectors(Y,X).normalize();
    const Z=V().crossVectors(X,Y);
    const ring=(v,s)=>s?Array.from({length:n},(_,i)=>{
      let t=tau*i/n;
      return v.clone().addScaledVector(X,s*cos(t)).addScaledVector(Z,s*sin(t)).toArray();
    }):Array(n).fill(v.toArray());
    band(c,ring(A,r),ring(B,R),caps&&r&&a,caps&&R&&b);
  }
  function cyl(c,a,b,r,R=r,n=10,caps=true){rod(c,[0,a,0],[0,b,0],r,R,n,caps);}
  function gem(c,x,y,z,w,h,d,n=5){
    for(let i=0;i<n;i++){
      const p=j=>[x+w*cos(tau*j/n),y,z+d*sin(tau*j/n)];
      tri(c,p(i),[x,y+h,z],p(i+1));tri(c,p(i+1),[x,y-h,z],p(i));
    }
  }
  function palm(variant){
    const H=variant?9.6:12.15, K=variant?3.45:1.35;
    function core(t){return [K*(t*t*(2.3-1.3*t)),t*H,.63*sin(t*4)];}
    const bark=[0x925a50,0xa4654e,0xb17555,0x915044];
    const ring=(t,r)=>{
      const [x,y,z]=core(t);
      return Array.from({length:7},(_,i)=>[x+r*cos(tau*i/7),y,z+r*sin(tau*i/7)]);
    };
    let prev=ring(0,.56);
    for(let i=1;i<=12;i++){
      const t=i/12,r=.21+.144*(1-t)+.11*pow(t,12);
      const next=ring(t,r);
      band(bark[(i+(i>7?2:0))%4],prev,next);
      prev=next;
      if(i%2===0){
        const lip=ring(t+.012,r+.055);
        band(0x69434a,next,lip);
        prev=lip;
      }
    }
    const [x,y,z]=core(1);
    for(let i=0;i<5;i++){
      const a=i*2.4;
      gem(i%2?0x95522e:0xc78633,x+.34*cos(a),y-.15+.25*sin(i*6),z+.34*sin(a),.25,.36,.25);
    }
    const greens=[[0x17705a,0x259755],[0x118166,0x4caa52],[0x69b849,0x279856],[0x3fa940,0x9acf46],[0x6abb41,0xb4d849]];
    // Each feather overlaps the midrib, with a swept-back point and a deep slit.
    for(let j=0;j<17;j++){
      const a=j*2.39996+(variant?1.1:0),u=cos(a),v=sin(a);
      const layer=Math.floor(j/4);
      const L=(4.45+.52*cos(5*j)-layer*.29)*(variant?.94:1);
      const rise=1.08+layer*.82+.32*sin(j*14);
      const sag=4.15+.55*sin(j*9)-layer*.43;
      const W=(.74+.11*cos(j*16))*(1-.07*layer),col=greens[layer];
      const feather=(t,side=0,sweep=0)=>{
        const f=Math.max(0,sin(Math.PI*t))**.78, w=side*W*f;
        const along=L*(t+sweep*f);
        return [x+along*u-w*v,y+rise*(2*t-t*t)-sag*t*t-Math.abs(w)*.56,z+along*v+w*u];
      };
      for(let k=0;k<7;k++){
        const s=k/7,t=(k+1)/7,A=feather(s),B=feather(t);
        for(const side of [-1,1]){
          const c=col[side>0?0:1],C=feather(s,side,.19),D=feather(t,side,.107);
          if(side===1){
            if(k<6)tri(c,A,D,B);
            if(k>0)tri(c,A,C,D);
          }else{
            if(k<6)tri(c,B,D,A);
            if(k>0)tri(c,D,C,A);
          }
        }
      }
    }
  }
  const ivory=0xf5edd9, cool=0xc3d3df, red=0xeb402d, metal=0x394364, blue=0x135774;
  function light(){
    const m=0x394065;
    cyl(0x7b819b,0,.46,.29,.24,7);
    cyl(m,.46,7.92,.136,.09,7);
    cyl(0xff9b19,.84,1.09,.139,.139,7,false);
    cyl(ivory,1.09,1.24,.136,.136,7,false);
    const arc=[[0,7.91,0],[.125,8.47,0],[.46,8.85,0],[.92,9.03,0],[2.56,9.18,0]];
    for(let i=1;i<arc.length;i++)rod(m,arc[i-1],arc[i],.091,.09,5,false);
    box(m,2.68,9.18,0,1.49,.19,.46);
    box(0xffeba2,2.68,9.055,0,1.34,.09,.36);
    box(0xff7541,3.4,9.2,0,.095,.155,.47);
  }
  function turbine(){
    cyl(cool,0,1.52,2.55,2.12);
    cyl(ivory,1.52,44.7,1.65,.85);
    cyl(red,3,4.3,1.61,1.58,10,false);
    box(cool,0,44.46,-1.04,2.67,2.54,5.6);
    box(ivory,0,45.64,-1.07,2.53,.64,5.04);
    rod(ivory,[0,44.7,1.47],[0,44.7,3.77],1.45,1.04,10);
    rod(cool,[0,44.7,3.77],[0,44.7,4.54],1.04,.18,10);
    for(let i=0;i<3;i++){
      const a=i*tau/3+.23;
      const pt=(r,w,z)=>[r*sin(a)+w*cos(a),44.7+r*cos(a)-w*sin(a),z+2.88];
      const sections=[[.86,.44,-.4],[4,1.36,-.82],[10,1.37,-.51],[21,.53,-.52],[23.45,.33,-.63],[25,.045,-.61]];
      let prev;
      sections.forEach(([r,l,b],i)=>{
        const d=(l-b)*.18;
        const ring=[pt(r,l,-.12),pt(r,l*.4,d),pt(r,b,0),pt(r,0,-d)];
        if(prev)band(i===4?red:ivory,prev,ring);
        prev=ring;
      });
    }
  }
  function lighthouse(){
    const n=14;
    const profile=[
      [0,4.18],[.82,4.08,cool],[1.22,3.49,metal],[2.05,3.35,ivory],
      [6,3.08,ivory],[10.2,2.79,red],[14.35,2.5,ivory],[18.5,2.21,red],
      [20.42,2.12,ivory],[21.05,3.07,ivory],[21.42,3.07,metal],
      [21.51,1.95,ivory],[22.44,1.95,red],[22.65,2.1,metal],
      [24.68,1.79,0xffd551],[24.9,2.29,metal],[26.46,.25,red],[27.53,.05,metal]
    ];
    profile.slice(1).forEach(([b,R,c],i)=>cyl(c,profile[i][0],b,profile[i][1],R,n,false));
    for(let i=0;i<n;i++){
      const point=(j,r,y)=>[cos(tau*j/n)*r,y,sin(tau*j/n)*r];
      rod(metal,point(i,2.96,21.38),point(i,2.96,22.55),.054,.054,4,false);
      rod(metal,point(i,2.96,22.55),point(i+1,2.96,22.55),.074,.074,4,false);
      rod(metal,point(i,2.06,22.53),point(i,1.83,24.86),.1,.1,4,false);
    }
    box(metal,0,2.64,3.26,1.65,2.94,.44);
    box(red,0,4.27,3.35,2.24,.26,1);
    for(const d of [-1,1])for(let j=0;j<4;j++){
      const h=7.9+j*4,r=3.46-.068*h;
      box(blue,d*r,h,0,.35,1.53,.78);
      box(blue,0,h,d*(r-.1),.82,1.54,.42);
    }
  }
  function yacht(){
    // Long axis X. Bow to starboard from the shore.
    const plan=[[-7.5,1.27],[-4,1.95],[1.7,1.83],[5.75,.87],[8.6,.05]];
    const hull=(h,w,l)=>[...plan,...plan.slice().reverse().map(([x,d])=>[x,-d])].map(([x,d])=>[x*l,h+.38*(x/8)**2,d*w]);
    band(blue,hull(-.61,.72,.82),hull(.39,.97,.97));
    band(0xff6434,hull(.39,.97,.97),hull(.55,.98,.98));
    band(ivory,hull(.55,.98,.98),hull(1.18,1,1),null,[0,1.18,0]);
    for(const side of [-1,1]){
      for(let j=0;j<3;j++)box(blue,.58-j*1.49,.92,side*1.88,.72,.28,.16);
    }
    box(ivory,-.63,1.53,0,5.9,.84,2.45);
    box(blue,-.98,2.03,0,4.6,.43,2.25);
    box(ivory,-.98,2.32,0,4.87,.16,2.54);
    rod(metal,[.72,2.38,0],[.72,19.95,0],.122,.069);
    rod(metal,[.83,3.65,0],[-6.85,3.65,0],.079);
    rod(cool,[.72,19.84,0],[8.49,1.44,0],.03,.03,4,false);
    rod(cool,[.72,19.84,0],[-7.44,1.49,0],.03,.03,4,false);
    for(const side of [-1,1]){
      function sail(t,u){
        return [.72+side*(.17+u*(1-t)*7.23),(side===1?3.08:3.79)+t*(side===1?14.43:15.53),.076+sin(Math.PI*u)*1.21*(1-t)];
      }
      const levels=[0,.072,.127,.19,.57,.73,.79,.982];
      const colors=[blue,0x22b9c1,0xff6434,ivory,ivory,side===1?ivory:red,ivory];
      for(let j=1;j<levels.length;j++)for(let i=0;i<4;i++){
        let t=levels[j-1],s=levels[j],a=i/4,b=(i+1)/4;
        face(colors[j-1],sail(t,a),sail(t,b),sail(s,b),sail(s,a));
      }
    }
    tri(red,[.72,19.82,0],[.72,19.08,0],[-1.3,19.45,.1]);
  }
  function rock(){
    const ring=(w,y,d,x,phase)=>Array.from({length:8},(_,i)=>{
      const t=tau*i/8;
      return [x+cos(t)*w*(1+.18*sin(i*6.76+phase)),y+.19*sin(i*7+phase),sin(t)*d];
    });
    const base=ring(2.42,-.63,2.39,0,.83),mid=ring(2.58,.65,1.97,.29,2),top=ring(1.67,1.72,1.38,-.27,.24);
    band(0x4b4560,base,mid);band(0x675e77,mid,top,null,[-1.05,2.87,.35]);
  }
  function pine(){
    cyl(0x68413b,0,6,.35,.2,6);
    for(let i=0;i<4;i++){
      const y=1.85+i*1.89,w=2.87-i*.47;
      const rim=Array.from({length:10},(_,j)=>[cos(tau*j/10+.53*i)*w,y+.54*sin(21*j+3*i),sin(tau*j/10+.53*i)*w]);
      const peak=[.09*sin(i),y+4.55-i*.31,0];
      band([0x154850,0x156356,0x267559,0x408f55][i],rim,Array(10).fill(peak),[0,y+.33,0]);
    }
  }
  function hotel(){
    const aqua=0x388daa,salmon=0xfd633e;
    box(ivory,0,11.13,0,29.6,22.26,12);
    box(blue,0,1.93,0,29.68,3.78,12.04);
    box(salmon,0,3.47,7.7,11,.5,4.13);
    for(let x=-13.8;x<=14;x+=4.6)box(ivory,x,1.93,6.6,.68,3.86,1.26);
    for(let floor=0;floor<6;floor++){
      const y=3.86+3.06*floor;
      box(ivory,0,y,.56,30.73,.25,14.57);
      for(const side of [-1,1]){
        box(blue,0,y+1.38,side*5.98,28.24,2.47,.16);
        box(aqua,side*14.77,y+1.55,0,.17,1.59,9.85);
        for(let x=-12;x<=12;x+=4){
          box(floor%2?aqua:0x449bb4,x,y+1.65,side*6.076,3.66,1.79,.05);
        }
      }
      box(0x94d5d4,0,y+.59,7.71,30.03,.88,.19);
      box(ivory,0,y+1.07,7.71,30.14,.11,.23);
      for(let j=0;j<8;j++){
        box(ivory,(j-3.5)*4,y+1.54,6.86,.23,3.01,1.86);
      }
    }
    box(ivory,0,22.3,.45,31,.61,15.09);
    box(salmon,0,22.7,.45,31.12,.21,15.19);
    box(ivory,-5.1,23.64,-.4,14,2.23,7);
    box(blue,-5.1,23.62,3.118,12.72,1.46,.08);
    box(ivory,-5.1,24.79,-.4,15,.34,8.03);
    box(salmon,-10.75,12.33,8.03,2.42,24.66,.54);
    for(let i=0;i<4;i++)box(0xffcb45,-10.75,21.91-i*1.17,8.38,1.5,.45,.19);
  }
  function house(){
    const tile=0xc94932,edge=0xed7642,shutter=0x0f87a4;
    box(ivory,0,2.74,0,10.21,5.48,7.72);
    for(const s of [-1,1]){
      tri(ivory,[-5.1,5.47,s*3.86],[5.1,5.47,s*3.86],[0,7.16,s*3.86]);
      face(tile,[0,7.27,-4.29],[0,7.27,4.28],[s*5.69,5.35,4.28],[s*5.69,5.35,-4.29]);
      for(const z of [-4.28,4.28]){
        rod(edge,[0,7.25,z],[s*5.69,5.33,z],.133,.133,5);
        for(const x of [-3.37,0,3.37]){
          for(const y of [1.68,4.31]){
            if(y===1.68&&x===0)continue;
            box(blue,x,y,z*.904,1.18,1.48,.14);
            for(const d of [-1,1])box(shutter,x+.832*d,y,z*.921,.41,1.48,.154);
            box(ivory,x,y-.78,z*.929,1.42,.12,.33);
          }
        }
      }
      rod(tile,[s*5.69,5.33,4.29],[s*5.69,5.33,-4.29],.14,.14,6);
      for(const z of [-1.67,1.67])for(const y of [1.68,4.31])box(blue,5.08*s,y,z,.18,1.46,1.25);
    }
    rod(edge,[0,7.27,-4.29],[0,7.27,4.29],.17,.17,7);
    box(ivory,3,6.33,-1.72,.84,2.33,.89);
    box(tile,3,7.49,-1.72,.99,.24,1.06);
    box(shutter,0,1.21,3.93,1.31,2.42,.25);
    box(tile,0,2.59,4.52,4.26,.24,1.52);
    for(let s of [-1,1]){
      box(ivory,s*1.83,1.29,5.07,.21,2.58,.21);
      rod(tile,[s*1.53,0,5.28],[s*1.53,.67,5.28],.26,.4);
      gem(0x51943b,s*1.53,.96,5.28,.57,.73,.57,7);
    }
    box(0xf5c890,0,.12,4.72,3.96,.24,2.12);
  }
  return {
    palm:model('palm',()=>palm(false)),palm2:model('palm2',()=>palm(true)),
    light:model('light',light),turbine:model('turbine',turbine),lighthouse:model('lighthouse',lighthouse),
    yacht:model('yacht',yacht),rock:model('rock',rock),pine:model('pine',pine),
    hotel:model('hotel',hotel),house:model('house',house)
  };
}
