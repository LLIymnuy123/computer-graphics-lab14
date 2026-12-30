"use strict";
const count=range("count","Сечений",2,101,41,"");
const step=range("step","Обработано",1,41,41,"");
const az=range("az","Поворот",-70,70,30);
const el=range("el","Наклон",-65,65,21);
const zoom=range("zoom","Масштаб",45,220,100," %");
const upper="#06776b",lower="#de6222",ink="#23496a";
function testPoint(k, y, top, bottom) {
  if (y <= top[k] && y >= bottom[k]) return false;
  top[k] = Math.max(top[k], y);
  bottom[k] = Math.min(bottom[k], y);
  return true;
}
function draw() {
  const N=+count.value, n=+step.value, detail=$("part").value==="detail";
  [count,step,az,el,zoom].forEach(r=>r.show());
  const rotate=camera(+az.value,+el.value);
  const x0=-pi,x1=detail?pi/8:pi;
  const sy=detail ? .046 : 3.8/Math.exp(9.5*pi);
  const mesh=surface(N);
  const samples=detail ? 73 : 129;
  const curves=Array.from({length:N},(_,j)=>{
    const start=129*(N-1-j);
    return mesh.v.slice(start,start+samples).map(([x,y,z])=>rotate([x,y*sy,z]));
  });
  const points=curves.flat();
  for(let x of [x0,x1])for(let z of [-pi,pi])points.push(rotate([x,0,z]));
  points.push(rotate([0,detail?2.45:.9,0]));
  const xx=points.map(p=>p[0]),yy=points.map(p=>p[1]);
  const l=Math.min(...xx),r=Math.max(...xx),b=Math.min(...yy),t=Math.max(...yy);
  const scale=Math.min((W-94)/(r-l),(H-96)/(t-b))*zoom.value/100;
  const xy=([x,y])=>[W/2+(x-(r+l)/2)*scale,H/2-5+(y-(t+b)/2)*scale];
  const screen=(x,y,z)=>xy(rotate([x,y,z]));
  const top=new Float64Array(2*W+1).fill(-Infinity);
  const bottom=new Float64Array(2*W+1).fill(Infinity);
  ctx.clearRect(0,0,W,H);ctx.lineJoin="round";ctx.lineCap="round";
  function line(a,b,color,w=1) {
    ctx.beginPath();ctx.moveTo(a[0],H-a[1]);ctx.lineTo(b[0],H-b[1]);
    ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
  }
  for(let i=-4;i<=4;i++) {
    const s=i*pi/4;
    line(screen(x0,0,s),screen(x1,0,s),"#c9dbe0");
    if(s<=x1)line(screen(s,0,-pi),screen(s,0,pi),"#c9dbe0");
  }
  if($("planes").checked) {
    for(let j=0;j<N;j++) {
      const z=pi-2*pi*j/(N-1);
      const points=[[x0,-2],[x1,-2],[x1,2],[x0,2]].map(([x,y])=>screen(x,y,z));
      ctx.beginPath();
      for(const [x,y] of points)ctx.lineTo(x,H-y);
      ctx.closePath();
      ctx.fillStyle=j===n-1?"#ffb34e33":"#00958906";ctx.fill();
      ctx.lineWidth=j===n-1?2:.65;ctx.strokeStyle=j===n-1?lower:"#519d9d50";ctx.stroke();
    }
  }
  const labels=[];
  function axis(start,end,name) {
    const color="#6a7d88",angle=Math.atan2(end[1]-start[1],end[0]-start[0]);
    line(start,end,color,1.3);
    for(const d of [-.42,.42])line(end,[end[0]-9*Math.cos(angle+d),end[1]-9*Math.sin(angle+d)],color,1.6);
    ctx.font="bold 17px Arial";ctx.fillStyle="#445c68";ctx.textAlign="center";
    labels.push([name,end[0]+15*Math.cos(angle),H-end[1]-15*Math.sin(angle)+5]);
  }
  axis(screen(x0,0,0),screen(x1+.18,0,0),"X");
  axis(screen(0,detail?-2.25:-1,0),screen(0,detail?2.45:.9,0),"Y");
  axis(screen(0,0,-pi),screen(0,0,pi+.18),"Z");
  let hidden=0,total=0;
  // x на экране монотонен в пределах сечения. Проверка выполняется
  // в каждом пересечённом столбце растра с линейной интерполяцией y.
  function trace(row,isSection) {
    ctx.beginPath();let previous=null,old=false;
    for(let i=1;i<row.length;i++) {
      const [x0,y0]=row[i-1],[x1,y1]=row[i];
      for(let k=Math.max(0,Math.ceil(2*x0));k<Math.min(top.length,Math.ceil(2*x1));k++) {
        const y=y0+(y1-y0)*(k/2-x0)/(x1-x0);
        const visible=testPoint(k,y,top,bottom);
        if(isSection) { if(!visible)hidden++; total++; }
        if(!previous && visible && x0>=0) {
          ctx.moveTo(x0,H-y0);ctx.lineTo(k/2,H-y);
        }
        if(previous && (old || visible || !$("hide").checked)) {
          ctx.moveTo(previous[0],previous[1]);ctx.lineTo(k/2,H-y);
        }
        old=visible;previous=[k/2,H-y];
      }
    }
    if(previous && old && row.at(-1)[0]<=W) {
      ctx.moveTo(...previous); ctx.lineTo(row.at(-1)[0],H-row.at(-1)[1]);
    }
    ctx.lineWidth=1.35;ctx.strokeStyle=ink;ctx.stroke();
  }
  let last;
  for(let j=0;j<n;j++) {
    const row=curves[j].map(xy);
    trace(row,true);
    if(last) {
      // Добавляем боковые рёбра между соседними сечениями.
      for(const i of [0,row.length-1]){
        const edge=[last[i],row[i]].sort((a,b)=>a[0]-b[0]);
        if(edge[1][0]-edge[0][0]<.5)line(edge[0],edge[1],ink);
        else trace(edge,false);
      }
    }
    last=row;
  }
  if($("horizons").checked){
    for(const [arr,color] of [[top,upper],[bottom,lower]]) {
      ctx.beginPath();let prev=false;
      arr.forEach((y,k)=>{
        if(Number.isFinite(y)) {
          if(prev)ctx.lineTo(k/2,H-y);else ctx.moveTo(k/2,H-y);
          prev=true;
        }else prev=false;
      });
      ctx.strokeStyle=color;ctx.lineWidth=2.6;ctx.stroke();
    }
  }
  ctx.strokeStyle="#f8fbfc";ctx.lineWidth=4;
  for(const item of labels) {ctx.strokeText(...item);ctx.fillText(...item);}
  ctx.textAlign="left";ctx.fillStyle="#324e61";ctx.font="17px Arial";
  ctx.fillText("y = 5z² cos x − exp(10x − π/2)",16,25);
  ctx.font="15px Arial";
  ctx.fillText("Шаг сетки  π/4",16,H-13);
  ctx.textAlign="right";
  ctx.fillText(detail?"Y на экране = 0,046 y":"Y на экране = 3,8 y / exp(9,5π)",W-15,H-13);
  $("pos").textContent="z = "+(pi-2*pi*(n-1)/(N-1)).toFixed(3).replace(".",",");
  $("stats").textContent="Скрыто "+(100*hidden/(total||1)).toFixed(1).replace(".",",")+" % отсчётов";
}
count.oninput=()=>{step.max=count.value;step.value=count.value;draw();};
$("restart").onclick=()=>{step.value=1;draw();};
$("finish").onclick=()=>{step.value=count.value;draw();};
$("next").onclick=()=>{step.value=+step.value+1;draw();};
$("obj").onclick=()=>saveFile("horizon.obj",toOBJ(surface(+count.value)));
for (const id of ["part","hide","planes","horizons"]) $(id).onchange=draw;
drag(az,el);draw();
