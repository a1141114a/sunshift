const T=THREE, V=T.Vector3, TAU=Math.PI*2, {abs,min,max,sin,cos,sqrt,atan2,floor,ceil,round,pow,exp}=Math;
const clamp=(x,a,b)=>min(b,max(a,x)), lerp=(a,b,k)=>a+(b-a)*k, damp=(a,b,k,dt)=>lerp(a,b,1-exp(-k*dt)), mod=(x,n)=>((x%n)+n)%n, angle=x=>mod(x+Math.PI,TAU)-Math.PI;
const courses=[
 {name:"落日海湾",en:"SUNSET BAY",grade:"入门",desc:"跨海大桥 · 高速弯",pts:[
 [0,13,0],[0,12,-163],[0,14,-396],[32,12,-535],[172,18,-621],[317,26,-587],[477,36,-669],[612,26,-613],[657,20,-493],[558,19,-360],[579,29,-228],[780,35,-126],[819,33,-22],[750,22,127],[585,17,199],[400,14,169],[285,15,234],[150,14,312],[37,11,265],[0,11,145]]},
 {name:"云顶山道",en:"ALPINE RUN",grade:"进阶",desc:"连续发卡弯 · 山顶隧道",pts:[
 [0,24,0],[0,37,-174],[39,53,-285],[153,49,-303],[267,40,-227],[344,36,-248],[359,43,-330],[237,59,-437],[116,63,-493],[102,60,-572],[185,51,-636],[421,32,-598],[588,21,-617],[685,25,-497],[633,37,-339],[505,57,-167],[477,63,-53],[529,57,15],[663,47,-36],[761,37,8],[737,30,125],[596,21,181],[428,25,163],[278,32,26],[194,31,52],[190,25,154],[134,16,238],[32,18,198]]},
 {name:"霓虹港",en:"NEON PORT",grade:"挑战",desc:"城市高架 · 复合弯",pts:[
 [0,18,0],[0,16,-262],[38,14,-359],[240,16,-417],[277,21,-543],[376,23,-624],[607,21,-616],[709,17,-563],[682,12,-446],[475,12,-386],[422,14,-290],[491,25,-213],[878,37,-203],[1015,32,-170],[1022,19,-57],[862,12,7],[788,12,156],[683,17,230],[543,25,164],[455,28,53],[305,25,31],[222,23,168],[79,18,219],[9,17,165]]}
];
function makeTrack(idx) {
 const spline=new T.CatmullRomCurve3(courses[idx].pts.map(p=>new V(...p)),true,'centripetal');
 spline.arcLengthDivisions=4000;
 let length=spline.getLength(), N=round(length/2.5), step=length/N, nodes=[];
 for(let i=0;i<N;i++){
  let p=spline.getPointAt(i/N), t=spline.getTangentAt(i/N);
  nodes.push({x:p.x,y:p.y,z:p.z,a:atan2(t.x,-t.z),hill:Math.asin(t.y)});
 }
 const at=i=>nodes[mod(i,N)];
 nodes.forEach((n,i)=>{
  n.k=angle(at(i+4).a-at(i-4).a)/(step*8);
  n.bank=clamp(-n.k*5.6,-0.087,0.087);
 });
 function sample(d){
  let u=mod(d,length)/step,i=floor(u),f=u-i,n=at(i),m=at(i+1),a=n.a+angle(m.a-n.a)*f;
  return {x:lerp(n.x,m.x,f),y:lerp(n.y,m.y,f),z:lerp(n.z,m.z,f),a,dx:cos(a),dz:sin(a),k:lerp(n.k,m.k,f),hill:lerp(n.hill,m.hill,f),bank:lerp(n.bank,m.bank,f)};
 }
 function pt(s,x=0,h=0){return offset(sample(s),x,h)}
 let xs=nodes.map(n=>n.x),zs=nodes.map(n=>n.z);
 return {idx,length,step,N,sample,pt,nodes,bounds:[min(...xs),max(...xs),min(...zs),max(...zs)]};
}
function offset(n,x=0,h=0){return new V(n.x+n.dx*x,n.y+h+x*n.bank,n.z+n.dz*x)}
function randomizer(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function timeText(s){if(!Number.isFinite(s)||s<=0)return "–:––.–––";let t=floor(s*1000);return floor(t/60000)+':'+String(floor(t/1000)%60).padStart(2,'0')+'.'+String(t%1000).padStart(3,'0')}
