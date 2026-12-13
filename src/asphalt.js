function makeAsphalt(idx=0) {
  // 18 by 30 metres, equal texel density along and across the track.
  const width=768,height=1280,wet=idx===2,scale=width/18;
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d',{alpha:false}),image=ctx.createImageData(width,height),out=image.data;
  const relief=new Float32Array(width*height);
  let seed=0x3ea451+idx*43;
  function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  // Tileable value noise. The small elongated grains catch the lights on the wet course.
  function layer(dx,dy,strength) {
    const nx=width/dx,ny=height/dy,knots=new Float32Array(nx*ny),row=new Float32Array(nx+1);
    for(let i=0;i<knots.length;i++)knots[i]=strength*(rand()*2-1);
    let k=0;
    for(let y=0;y<height;y++){
      let v=y/dy,lo=(v|0)*nx,hi=(lo+nx)%knots.length;
      v-=v|0;v*=v*(3-2*v);
      for(let j=0;j<nx;j++)row[j]=knots[lo+j]+v*(knots[hi+j]-knots[lo+j]);
      row[nx]=row[0];
      for(let j=0;j<nx;j++){
        let a=row[j],slope=(row[j+1]-a)/dx;
        for(let i=0;i<dx;i++)relief[k++]+=a+i*slope;
      }
    }
  }
  layer(48,128,5);layer(12,16,4.5);layer(wet?8:3,4,7);
  const wear=new Float32Array(width+80),glow=new Float32Array(width+80),base=new Float32Array(width);
  const bell=(x,s)=>Math.exp(-x*x/(s*s));
  const color=wet?[44,42,75]:idx===1?[84,88,98]:[83,83,102];
  for(let u=-40;u<width+40;u++){
    const x=u/scale-9,d=Math.abs(x),n=Math.abs(x-6*Math.round(x/6));
    const wheel=n-.84;
    // Rubber deposits, two tread ridges, and the cooler strip between adjacent lanes.
    wear[u+40]=6*bell(wheel,.495)+3.75*bell(wheel,.195)+2.5*bell(Math.abs(wheel)-.077,.041)-2.7*bell(n,.52);
    glow[u+40]=.32*bell(d-7.12,2.48)+.56*bell(d-7.57,.64)+.52*bell(d-7.87,.14)+.16*bell(d-6.83,.115);
    if(u>=0&&u<width)base[u]=2.1-16*bell(d-9,.67)-2.8*bell(n-2.58,.084)+1.2*(rand()-.5);
  }
  let ptr=0;
  for(let y=0;y<height;y++){
    let a=y*Math.PI*2/height;
    const amt=.85+.18*Math.cos(a*3)+.11*Math.sin(a*5);
    const shift=40+Math.round(6*Math.sin(a)+3*Math.sin(a*3));
    const ripple=40+Math.round(5*Math.cos(a*5)+4*Math.sin(a*12)+5*(rand()-.5));
    const pool=.77+.21*Math.sin(a*3)+.17*Math.cos(a*2)+.11*Math.sin(a*13)+.18*(rand()-.5);
    for(let x=0;x<width;x++,ptr++){
      const r=rand(),g=relief[ptr],speck=r>.977?19:r<.031?-14:0;
      const l=g+base[x]-wear[x+shift]*amt+(r-.5)*26+speck;
      const m=wet?glow[x+ripple]*Math.max(0,pool+.028*g+.33*(r-.5)):0;
      const j=ptr*4;
      out[j]=color[0]+l+m*(x<384?138:14);
      out[j+1]=color[1]+l+m*(x<384?13:104);
      out[j+2]=color[2]+l+m*(x<384?87:145);
      out[j+3]=255;
    }
  }
  ctx.putImageData(image,0,0);
  // Sparse, worn-in brake marks. Endpoints dissolve well before the repeat boundary.
  for(let i=0;i<8;i++) {
    const x=(3+6*(i%3)+(rand()-.5)*2.75)*scale,y=32+rand()*740;
    const len=130+rand()*349,bend=(rand()-.5)*63;
    const ink=ctx.createLinearGradient(0,y,0,y+len);
    ink.addColorStop(0,'rgba(13,10,25,0)');
    ink.addColorStop(.33,'rgba(13,10,25,.092)');
    ink.addColorStop(.7,'rgba(13,10,25,.064)');
    ink.addColorStop(1,'rgba(13,10,25,0)');
    ctx.strokeStyle=ink;
    for(const side of [-1,1])for(const off of [-2,2]){
      const u=x+side*35+off;
      ctx.lineWidth=3.5;ctx.beginPath();ctx.moveTo(u,y);
      ctx.quadraticCurveTo(u+bend*.15,y+len*.55,u+bend,y+len);ctx.stroke();
    }
  }
  const tex=new THREE.CanvasTexture(canvas);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.anisotropy=4;
  return tex;
}
