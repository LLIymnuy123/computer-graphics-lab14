"use strict";
const $=id=>document.getElementById(id);
const canvas=$("view"), ctx=canvas.getContext("2d");
const W=canvas.width/2,H=canvas.height/2;
ctx.scale(2,2);
function saveFile(file,text) {
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([text],{type:"text/plain"}));
  a.download=file; a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function range(id, title, min, max, value, unit="°") {
  $(id).innerHTML='<label for="'+id+'Val">'+title+' <output></output></label>'+
    '<input type="range" min="'+min+'" max="'+max+'" value="'+value+'" id="'+id+'Val">';
  const input=$(id+"Val");
  input.oninput=()=>draw();
  input.show=()=>$(id).querySelector('output').textContent=input.value+unit;
  return input;
}
function camera(az,el) {
  const a=az*pi/180,e=el*pi/180;
  const [sa,ca,se,ce]=[Math.sin(a),Math.cos(a),Math.sin(e),Math.cos(e)];
  return ([x,y,z])=>[ca*x-sa*z,ce*y-se*(sa*x+ca*z),se*y+ce*(sa*x+ca*z)];
}
function drag(az,el) {
  let prev;
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId); prev=[e.clientX,e.clientY];
  };
  canvas.onpointermove=e=>{
    if(!prev)return;
    az.value=+az.value+(e.clientX-prev[0])*0.5;
    el.value=+el.value+(e.clientY-prev[1])*0.5;
    prev=[e.clientX,e.clientY];draw();
  };
  canvas.onlostpointercapture=()=>prev=null;
}
