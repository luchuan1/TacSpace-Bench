const $=id=>document.getElementById(id);
const tasks={
 space:["Tac-BlindBox3D","Find the object left of the raised one and put it in the dish.","Contact A is 65.4 mm left of B and 31.7 mm lower in the robot frame. C marks the dish rim. Drag the 3D map to rotate it.",[[10.17,"A · First object"],[13.56,"B · Raised object"],[19.95,"C · Dish rim"],[38.43,"Lift"]]],
 object:["Tac-BlindObjID","Find the sponge by touch and lift it up.","The hand rejects the first item, then lifts the sponge. The same presentation station is reused, so touches on different objects can occupy the same cell.",[[5.93,"First contact"],[9.18,"Reject"],[13.6,"Second contact"],[22.79,"Lift"]]],
 property:["Tac-HiddenProp","Pick the heavier bottle and place it in the round dish.","Both bottles look alike. The expert probes each one before choosing which to lift.",[[6.71,"First probe"],[10.17,"Next probe"],[19.64,"Select"],[20.47,"Lift"]]],
 sighted:["Tac-BlindID · Sighted","Place the empty bottle in the round dish.","This sighted comparison uses a head camera. The contact map is shown to the observer. The vision-only model does not receive touch.",[[5.21,"Contact"],[7.53,"Select"],[7.98,"Lift"],[12.17,"Complete"]]]
};
const movie=$("movie"),rgb=$("rgb"),reduced=matchMedia("(prefers-reduced-motion: reduce)");
let tag,clip,loop,forces,showRGB,rate,lastTick=-1,visible=true;
function refresh(){
 const t=Math.min(movie.currentTime*clip.speed,clip.seconds);
 const tick=Math.floor(t*100+0.0005);
 if(lastTick===tick)return;
 lastTick=tick;
 $("force").textContent=(forces[tick] || 0).toFixed(2)+" N";
 $("clock").textContent=t.toFixed(2)+" s";
 $("seek").value=10000*t/clip.seconds;
 $("seek").setAttribute('aria-valuetext',t.toFixed(2)+' simulation seconds');
 $("seek").style.setProperty('--at',100*t/clip.seconds+'%');
 let milestone=tasks[tag][3].filter(([when])=>when<=t+.0001).length-1;
 [...$("events").children].forEach((b,i)=>b.setAttribute("aria-current",i===milestone));
 Spatial.paint(tag,tick);
 if(showRGB && rgb.readyState>=1 && Math.abs(rgb.currentTime-movie.currentTime)>.06)rgb.currentTime=movie.currentTime;
}
function animate(){refresh();if(!movie.paused && visible)loop=requestAnimationFrame(animate)}
function play(){movie.play().catch(()=>{});if(showRGB)rgb.play().catch(()=>{})}
function status(){
 $("toggle").textContent=movie.paused?"▶":"❚❚";
 $("toggle").setAttribute("aria-label",movie.paused?"Play replay":"Pause replay");
 cancelAnimationFrame(loop);
 if(movie.paused)rgb.pause();else animate();
}
function speed(n){
 rate=n;rgb.playbackRate=movie.playbackRate=rate/clip.speed;
 $("speed").textContent=n+"×";
}
function seek(t){
 movie.currentTime=t/clip.speed;
 if(showRGB)rgb.currentTime=movie.currentTime;
 refresh();
}
function choose(name,user=false){
 movie.pause();rgb.pause();cancelAnimationFrame(loop);
 tag=name;clip=replays[name];lastTick=-1;
 const [suite,question,caption,events]=tasks[name];
 document.querySelectorAll('[data-tag]').forEach(b=>b.setAttribute("aria-pressed",b.dataset.tag===tag));
 $("suite").textContent=suite;$("question").textContent=question;$("caption").textContent=caption;
 $("end").textContent=clip.seconds.toFixed(1)+" s";
 $("events").replaceChildren();
 events.forEach(([time,text])=>{
  const b=document.createElement("button"),stamp=document.createElement("span");
  stamp.textContent=time.toFixed(2)+" s";b.append(stamp,text);b.onclick=()=>{movie.pause();seek(time)};
  $("events").append(b);
 });
 forces=Array(Math.round(clip.seconds*100)+1).fill(0);
 for(const [tick,pad,,,,mN] of maps[name].touches){
  if(pad<5)forces[tick]=Math.max(forces[tick],mN/1000);
 }
 const peak=Math.max(...forces);
 const path=forces.map((x,i)=>(i?"L":"M")+(1000*i/100/clip.seconds).toFixed(2)+" "+(42-39*x/peak).toFixed(2)).join(" ");
 $("trace").setAttribute("d",path);$("area").setAttribute("d",path+" L1000 43H0Z");
 showRGB=["property","sighted"].includes(tag);
 rgb.hidden=!showRGB;
 if(showRGB)rgb.src="assets/"+tag+"-rgb.mp4";else {rgb.removeAttribute("src");rgb.load()}
 $("vision").textContent=showRGB?"Head RGB":"RGB off";
 movie.poster="assets/"+tag+".jpg";
 movie.onloadedmetadata=()=>{
  if(!user && tag==="space")seek(reduced.matches?20.1:13.63);
  refresh();
 };
 movie.src=$("direct").href="assets/"+tag+".mp4";
 speed(clip.speed);
 refresh();status();if(user||!reduced.matches)play();
}
document.querySelectorAll('[data-tag]').forEach(b=>b.onclick=()=>choose(b.dataset.tag,true));
$("seek").oninput=e=>seek(clip.seconds*e.target.value/10000);
$("speed").onclick=()=>speed(rate===4?1:rate*2);
$("toggle").onclick=()=>movie.paused?play():movie.pause();
movie.onclick=$("toggle").onclick;
movie.onplay=movie.onpause=status;movie.onseeked=refresh;
document.addEventListener("visibilitychange",()=>{if(document.hidden)movie.pause()});
new IntersectionObserver(([e])=>{
 visible=e.isIntersecting;
 if(!visible)movie.pause();else if(!movie.paused)status();
}).observe(movie);
const groups=[
 ["01 · Blind object recognition",[["object_voxel","3D-Voxel-BC"],["object_vision","Vision-Only BC · masked"],["object_smol","SmolVLA · tactile state"]]],
 ["02 · Hidden properties",[["hidden_voxel_v2","3D-Voxel-BC"],["hidden_vision_v2","Vision-Only BC"]]],
 ["04 · Object placement · sighted control",[["sighted_bc_v2","Vision-Only BC"],["sighted_smol_v2","SmolVLA · K = 6"],["sighted_smol_v2_k4","SmolVLA · K = 4"]]]
];
function populate(split){
 document.querySelectorAll('[data-split]').forEach(b=>b.setAttribute("aria-pressed",b.dataset.split===split));
 const table=$("rows");table.replaceChildren();
 for(const [title,models] of groups){
  const tr=table.insertRow();const th=document.createElement("th");th.colSpan=7;th.textContent=title;tr.append(th);
  for(const [key,name] of models){
   const stats=(results.tracks[key]||results.locked_object_tracks[key])[split];
   const row=table.insertRow();row.insertCell().textContent=name;
   const cell=row.insertCell(),bar=document.createElement('span'),fill=document.createElement('i');
   bar.className="track";fill.style.width=stats.success_rate*100+"%";bar.append(fill);cell.append(bar,stats.success+"/"+stats.episodes);
   for(const s of stats.funnel)row.insertCell().textContent=s;
   row.insertCell().textContent=stats.overspeed+" / "+stats.penetration;
  }
 }
 $("scope").textContent=(split==="development"?"Paired development scenes within each task. ":"Five actual training episodes per setting. ")+
 "S1–S4 count trials reaching each milestone. Speed and depth count trials with overspeed or at least 5 mm penetration. No spatial policy run is included. K is the number of actions executed per prediction.";
}
document.querySelectorAll('[data-split]').forEach(b=>b.onclick=()=>populate(b.dataset.split));
populate("development");choose("space");
const grid=$("paired");
function entry(text,cls){
 const node=document.createElement("div");node.className=cls;node.textContent=text;grid.append(node);return node;
}
["Target order","First","Second","Third"].forEach(v=>entry(v,"label"));
for(const [label,groups] of Object.entries(pairedSlots)){
 entry(label,"method");
 groups.forEach(values=>{
  const cell=entry("","unit"),dots=document.createElement('span');dots.className='dots';
  for(const hit of values){const dot=document.createElement("i");if(hit)dot.className="hit";dots.append(dot)}
  cell.append(dots,values.filter(Boolean).length+"/"+values.length);
 });
}
entry("Each column pairs the same development scenes across methods. Filled circles mark successful trials.","note");
