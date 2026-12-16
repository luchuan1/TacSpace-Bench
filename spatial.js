// Orthographic projection in robot coordinates, all lengths in millimetres.
const Spatial = (() => {
 const byId=id=>document.getElementById(id);
 const map=byId("map"), pair=[byId("prediction"),byId("reference")];
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
 const main={a:.42,e:.67}, compare={a:-.43,e:.74};
 let last,voxels=true,probe=4;
 function orbit(canvas,state,draw) {
  let drag;
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,state.a,state.e]};
  canvas.onpointermove=e=>{
   if(!drag)return;
   state.a=drag[2]+(e.clientX-drag[0])*.009;
   state.e=clamp(drag[3]-(e.clientY-drag[1])*.007,.13,1.51);
   draw();
  };
  canvas.onlostpointercapture=canvas.onpointercancel=()=>drag=null;
  canvas.onkeydown=e=>{
   if(!e.key.startsWith("Arrow"))return;
   e.preventDefault();state.a+=({ArrowLeft:-.12,ArrowRight:.12}[e.key]||0);
   state.e=clamp(state.e+({ArrowUp:.12,ArrowDown:-.12}[e.key]||0),.13,1.51);
   draw();
  };
 }
 function viewport(canvas,state,origin,span,offset){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w || !h)return;
  const d=Math.min(devicePixelRatio||1,2);
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  }
  const ctx=canvas.getContext("2d");
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);ctx.lineCap='round';ctx.lineJoin='round';
  const ca=Math.cos(state.a),sa=Math.sin(state.a),se=Math.sin(state.e),ce=Math.cos(state.e);
  const k=Math.min(.94*w/(Math.abs(sa)*span[0]+Math.abs(ca)*span[1]),
      .86*h/(se*(Math.abs(ca)*span[0]+Math.abs(sa)*span[1])+ce*span[2]));
  function project([x,y,z]){x-=origin[0];y-=origin[1];z-=origin[2];const depth=ca*x+sa*y;
   return [w*.5+k*(sa*x-ca*y),h*offset-k*(se*depth+ce*z),depth*ce-z*se]}
  function path(pts,ink,width=1,fill=null){
   ctx.beginPath();ctx.moveTo(...pts[0].slice(0,2));
   for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);
   if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
   if(ink){ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.stroke()}
  }
  function dot([x,y],rad,color){ctx.beginPath();ctx.arc(x,y,rad,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()}
  function cubePainter(size,colors,stroke){
   const center=project(origin);
   const corners=Array.from({length:8},(_,i)=>project(origin.map((x,ax)=>x+((i>>ax&1)-.5)*size[ax])).map((q,i)=>q-center[i]));
   const faces=[[0,2,6,4],[0,1,5,4],[4,5,7,6]];
   if(ca<0)faces[0]=faces[0].map(j=>j+1);
   if(sa<0)faces[1]=faces[1].map(j=>j+2);
   return ([x,y])=>{for(let i=0;i<3;i++){
    ctx.beginPath();for(const j of faces[i])ctx.lineTo(x+corners[j][0],y+corners[j][1]);
    ctx.closePath();ctx.fillStyle=colors[i];ctx.fill();ctx.strokeStyle=stroke||colors[i];ctx.lineWidth=stroke ? .9 : .4;ctx.stroke();
   }};
  }
  function grid(x1,x2,y1,y2,z,n,m,color) {
   for(let i=0;i<=n;i++){const x=x1+(x2-x1)*i/n;path([[x,y1,z],[x,y2,z]].map(project),color)}
   for(let i=0;i<=m;i++){const y=y1+(y2-y1)*i/m;path([[x1,y,z],[x2,y,z]].map(project),color)}
  }
  return {ctx,w,h,k,project,path,dot,cubePainter,grid};
 }
 function paint(tag,tick){
  last=[tag,tick];
  const data=maps[tag],close=tag==="object";
  const p=viewport(map,main,close?[335,-153,87]:[340,-40,75],close?[245,245,210]:[247,505,177],.53);
  if(!p)return;
  const {ctx,w,h,k,project,path,dot,grid,cubePainter}=p;
  const cells=data.cells.filter(x=>x[0]<=tick);
  byId("count").textContent=cells.length+" / 216 cells";
  if(close)grid(215,455,-273,-33,20,6,6,"#385488");
  else grid(220,460,-290,210,20,6,12,"#3d588b");
  const right=project([220,-290,20]);
  if(!close && right[0]>0 && right[0]<w-10){
   ctx.font="10px monospace";ctx.fillStyle="#c0cfee";
   for(const [s,x,y,z] of [["X",267,-290,20],["Y",220,-243,20],["Z",220,-290,67]]){
    const tip=project([x,y,z]);path([right,tip],"#a4bcf1",1.3);
    ctx.fillText(s,tip[0]-3,tip[1]-4);
   }
  }
  const cube=cubePainter([40,500/6,250/6],["#477ff74d","#3674ed60","#81b4ff55"],"#75a6fe99");
  if(voxels)cells.map(([,a,b,c])=>project([220+(a+.5)*40,-290+(b+.5)*500/6,20+(c+.5)*250/6])).sort((a,b)=>b[2]-a[2]).forEach(cube);
  const idx=Math.min(data.poses.length-1,Math.floor(tick/10));
  const f0=data.poses[idx], f1=data.poses[Math.min(data.poses.length-1,idx+1)];
  const points=Array.from({length:18},(_,j)=>project([0,1,2].map(i=>{
   let n=j*3+i;return f0[n]+(f1[n]-f0[n])*(tick%10)/10;
  })));
  // The translucent scaffold follows joint and pad positions, never object geometry.
  const hand=[[0,1,2,3,4,13],[0,5,6,14],[0,7,8,15],[0,9,10,16],[0,11,12,17],[5,7,9,11]];
  const trail=data.poses.slice(Math.max(0,idx-15),idx+1).map(f=>project(f.slice(45,48)));
  if(trail.length>1){ctx.setLineDash([2,4]);path(trail,"#d6e8ff90",1.5);ctx.setLineDash([])}
  path([0,5,7,9,11,0].map(i=>points[i]),"#bbd7ff98",1,"#679aff3a");
  for(const ids of hand){
   const pts=ids.map(i=>points[i]);path(pts,"#638ce76b",clamp(11*k,4,11));path(pts,"#cce3ff",clamp(3.1*k,1.5,3.6));
  }
  points.forEach((pt,j)=>{dot(pt,j>12?4.2:3.1,"#e2f0ff");dot(pt,j>12?2.5:1.8,"#4d7fcb")});

  for(const [time,,x,y,z] of data.touches){
   if(time>tick)break;
   const at=project([x/10,y/10,z/10]);
   if(tick-time<4){dot(at,8,"#ffad493a")}
   dot(at,1.7,"#ffb366");
  }
  if(tag==="space"){
   const annotations=[[1017,"A",[385.345,-90.167,87.522],-1],[1356,"B",[382.599,-155.581,119.20],1],[1995,"C",[281.621,12.847,31.217],-1]];
   if(tick>=1356){
    ctx.setLineDash([4,3]);path([annotations[0][2],annotations[1][2]].map(project),"#ffe1b8",1.5);ctx.setLineDash([]);
   }
   for(const [time,code,xyz,side] of annotations){
    if(tick<time)continue;
    const pos=project(xyz),q=[clamp(pos[0]+side*27,14,w-14),clamp(pos[1]-30,52,h-45)];
    path([pos,q],"#ffc689",1.1);dot(pos,4.6,"#ffad5d");dot(q,10.5,"#ffbf79");
    ctx.font="bold 12px Arial";ctx.fillStyle="#0b2044";ctx.textAlign="center";ctx.fillText(code,q[0],q[1]+4);ctx.textAlign="left";
   }
  }
 }
 const repaint=()=>{if(last)paint(...last)};
 orbit(map,main,repaint);
 byId("voxels").onclick=()=>{voxels=!voxels;byId("voxels").setAttribute("aria-pressed",voxels);repaint()};
 byId("resetView").onclick=()=>{Object.assign(main,{a:.42,e:.67});repaint()};
 function drawStudy(){
  const frame=study.steps[probe-1];
  pair.forEach((canvas,i)=>{
   const p=viewport(canvas,compare,[325,-25,64],[340,530,140],.55);
   if(!p)return;
   const {ctx,grid,project,cubePainter,dot,path}=p;
   grid(160,490,-290,240,15,8,13,"#c4d3ea");
   const cube=cubePainter(study.extent.map((v,j)=>v/study.grid[j]),i?["#6b7a91","#4d607f","#aebed4"]:["#2655c0","#173898","#679cf5"]);
   const positions=i?frame.truth:frame.pred;
   positions.map(project).sort((p,q)=>q[2]-p[2]).forEach(cube);
   if(byId("showHits").checked)for(const h of frame.hits)dot(project(h),2.6,"#f17c28");
   // Centers and pairwise relations come from two independent model heads.
   const centers=i?frame.gtCenters:frame.centers;
   const a=project(centers[+source.value]), b=project(centers[+dest.value]);
   const dir=Math.atan2(b[1]-a[1],b[0]-a[0]);
   const ink=i?"#273c5e":"#082c83";
   path([a,b],"#ffffffe6",4);
   path([a,b],ink,1.8);
   const length=Math.hypot(a[0]-b[0],a[1]-b[1]);
   if(length>28){
    const at=(d,t)=>[b[0]-d*Math.cos(dir+t),b[1]-d*Math.sin(dir+t)];
    path([at(20,-.22),at(12,0),at(20,.22)],ink,2);
   }
   [a,b].forEach((pos,n)=>{
    const q=length<21?[pos[0]+(n?12:-12),pos[1]]:pos;
    dot(q,10.5,"#fff");dot(q,8.6,ink);ctx.fillStyle="white";ctx.font="bold 11px Arial";ctx.textAlign="center";ctx.fillText(n+1,q[0],q[1]+3.7);
   });
  });
 }
 pair.forEach(canvas=>orbit(canvas,compare,drawStudy));
 const source=byId("from"),dest=byId("to");
 for(const s of [source,dest])study.order.forEach((name,i)=>s.add(new Option(name,i)));
 source.value=0;dest.value=2;
 function relation(){
  const frame=study.steps[probe-1],i=+source.value,j=+dest.value;
  const labels=["forward (+X)","back (−X)","left (+Y)","right (−Y)","above (+Z)","below (−Z)"];
  const readout=byId("pairresult");readout.replaceChildren();
  for(const [name,dr,ds] of [["Prediction",frame.pairDir,frame.pairDist],["Reference",frame.gtDir,frame.gtDist]]){
   const line=document.createElement('div');
   for(const value of [name,labels[dr[i][j]],ds[i][j]+" mm"]){const el=document.createElement("span");el.textContent=value;line.append(el)}
   readout.append(line);
  }
 }
 for(const s of [source,dest])s.onchange=()=>{
  if(source.value===dest.value)(s===source?dest:source).value=(+s.value+1)%4;
  relation();drawStudy();
 };
 function step(i){
  probe=i;const frame=study.steps[probe-1];
  document.querySelectorAll("[data-probe]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.probe===i));
  byId("iou").textContent=frame.iou.toFixed(3);byId("chamfer").textContent=frame.chamfer.toFixed(2)+" mm";
  byId("numhits").textContent=frame.hits.length;relation();drawStudy();
 }
 byId("showHits").onchange=drawStudy;
 byId("resetStudy").onclick=()=>{Object.assign(compare,{a:-.43,e:.74});drawStudy()};
 document.querySelectorAll("[data-probe]").forEach(b=>b.onclick=()=>step(+b.dataset.probe));
 const redraw=()=>{repaint();drawStudy()};
 new ResizeObserver(redraw).observe(map);
 window.addEventListener('resize',redraw);
 for(const canvas of [map,...pair])canvas.addEventListener('contextrestored',redraw);
 step(4);
 return {paint};
})();
