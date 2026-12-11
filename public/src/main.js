import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { io } from "/socket.io/socket.io.esm.min.js";

const mount = document.querySelector("#game");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bc8d0);
scene.fog = new THREE.Fog(0x9bc8d0, 65, 180);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 300);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd8f2ff, 0x486044, 2.0));
const sun = new THREE.DirectionalLight(0xffedc2, 2.2);
sun.position.set(-35, 55, 20); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); scene.add(sun);

const mat = (color, roughness=1) => new THREE.MeshStandardMaterial({ color, roughness });
const sandMat=mat(0xd9c18a), grassMat=mat(0x65965a), darkGrass=mat(0x3d714b), trunkMat=mat(0x795239), leafMat=mat(0x2f7650), leaf2Mat=mat(0x4e955d), rockMat=mat(0x858d87), waterMat=new THREE.MeshStandardMaterial({color:0x287f9b,roughness:.28,metalness:.12});
const ocean = new THREE.Mesh(new THREE.PlaneGeometry(400,400),waterMat); ocean.rotation.x=-Math.PI/2; ocean.position.y=-1.4; scene.add(ocean);
const island = new THREE.Mesh(new THREE.CylinderGeometry(48,53,5,64),sandMat); island.position.y=-1.2; island.receiveShadow=true; scene.add(island);
const lawn = new THREE.Mesh(new THREE.CylinderGeometry(46,50,2.2,64),grassMat); lawn.position.y=1.15; lawn.receiveShadow=true; scene.add(lawn);
const centerPatch = new THREE.Mesh(new THREE.CircleGeometry(23,48),darkGrass); centerPatch.rotation.x=-Math.PI/2; centerPatch.position.y=2.27; scene.add(centerPatch);

const rand=(a,b)=>a+Math.random()*(b-a);
const resources=[];
function addTree(x,z){
  const group=new THREE.Group(); group.position.set(x,2.1,z);
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.35,.55,3.2,7),trunkMat);trunk.position.y=1.5;trunk.castShadow=true;group.add(trunk);
  for(let i=0;i<3;i++){const crown=new THREE.Mesh(new THREE.ConeGeometry(2.1-i*.28,3.2,7),i%2?leafMat:leaf2Mat);crown.position.y=3.2+i*.95;crown.castShadow=true;group.add(crown);}
  scene.add(group);resources.push({group,type:"wood",x,z,active:true});
}
function addRock(x,z){
  const group=new THREE.Group();group.position.set(x,2.2,z);
  const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(1.2,0),rockMat);rock.scale.set(1.2,.8,1);rock.rotation.set(rand(0,1),rand(0,6),rand(0,1));rock.castShadow=true;group.add(rock);scene.add(group);
  resources.push({group,type:"stone",x,z,active:true});
}
for(let i=0;i<46;i++){const a=rand(0,Math.PI*2),r=rand(10,43);addTree(Math.cos(a)*r,Math.sin(a)*r);}
for(let i=0;i<17;i++){const a=rand(0,Math.PI*2),r=rand(8,39);addRock(Math.cos(a)*r,Math.sin(a)*r);}
for(let i=0;i<35;i++){const a=rand(0,Math.PI*2),r=rand(7,44),x=Math.cos(a)*r,z=Math.sin(a)*r;const bush=new THREE.Mesh(new THREE.SphereGeometry(rand(.25,.55),7,6),leafMat);bush.position.set(x,2.35,z);bush.scale.y=.7;scene.add(bush);}

const player=new THREE.Group();
const body=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.9,4,8),mat(0x426f9c));body.position.y=1.05;body.castShadow=true;player.add(body);
const head=new THREE.Mesh(new THREE.SphereGeometry(.34,12,10),mat(0xd6aa83));head.position.y=1.95;head.castShadow=true;player.add(head);
const pack=new THREE.Mesh(new THREE.BoxGeometry(.58,.65,.28),mat(0x8a633e));pack.position.set(0,1.1,.48);player.add(pack);
scene.add(player);player.position.set(0,2.25,0);

const socket=io();
const remotes=new Map();
function makeRemote(data){if(remotes.has(data.id))return;const g=new THREE.Group();const b=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.9,4,8),mat(0xc78d55));b.position.y=1.05;g.add(b);const h=new THREE.Mesh(new THREE.SphereGeometry(.34,12,10),mat(0xe4bd98));h.position.y=1.95;g.add(h);scene.add(g);remotes.set(data.id,g);}
socket.on("world:players",list=>list.forEach(p=>{if(p.id!==socket.id)makeRemote(p);}));
socket.on("player:joined",p=>{makeRemote(p);notify(p.name+" joined the island");});
socket.on("player:moved",p=>{if(p.id===socket.id)return;makeRemote(p);const g=remotes.get(p.id);g.position.set(p.x,2.25,p.z);g.rotation.y=p.rotation;});
socket.on("player:left",id=>{const g=remotes.get(id);if(g){scene.remove(g);remotes.delete(id);}});
function updateOnline(){document.querySelector("#online-count").textContent=`● ${remotes.size+1} explorer${remotes.size===0?"":"s"}`;}
socket.on("connect",updateOnline);socket.on("player:joined",updateOnline);socket.on("player:left",updateOnline);

const keys={};addEventListener("keydown",e=>{keys[e.code]=true;if(["Space","ArrowUp","ArrowDown"].includes(e.code))e.preventDefault();if(e.code==="KeyV")toggleCamera();if(e.code==="KeyE")gather();});
addEventListener("keyup",e=>keys[e.code]=false);
let yaw=0,pitch=.28,dragging=false,lastX=0,lastY=0,firstPerson=false,velocityY=0,onGround=true;
renderer.domElement.addEventListener("pointerdown",e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener("pointerup",()=>dragging=false);
renderer.domElement.addEventListener("pointermove",e=>{if(!dragging)return;yaw-=(e.clientX-lastX)*.005;pitch=Math.max(-.15,Math.min(.85,pitch+(e.clientY-lastY)*.003));lastX=e.clientX;lastY=e.clientY;});
function toggleCamera(){firstPerson=!firstPerson;document.querySelector("#camera-button").textContent=`CAMERA: ${firstPerson?"FIRST":"THIRD"} [V]`;}
document.querySelector("#camera-button").addEventListener("click",toggleCamera);

const stats={health:100,hunger:100,thirst:100,wood:0,stone:0};
let lastSurvival=performance.now(),lastNetwork=0,dayClock=8*60,toastTimer;
function notify(message){const el=document.querySelector("#toast");el.textContent=message;el.classList.remove("hidden");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.add("hidden"),2100);}
function refreshHud(){
 for(const key of ["health","hunger","thirst"]){document.querySelector("#"+key+"-fill").style.width=stats[key]+"%";document.querySelector("#"+key+"-value").textContent=Math.round(stats[key]);}
 document.querySelector("#wood-count").textContent=stats.wood;document.querySelector("#stone-count").textContent=stats.stone;document.querySelector("#quest-progress").textContent=`Wood: ${Math.min(stats.wood,5)} / 5 ${stats.wood>=5?"✓":" "}`;
}
function gather(){
 let nearest=null,best=4.2;
 for(const item of resources){if(!item.active)continue;const d=Math.hypot(player.position.x-item.x,player.position.z-item.z);if(d<best){best=d;nearest=item;}}
 if(!nearest){notify("No resources close enough.");return;}
 nearest.active=false;nearest.group.visible=false;stats[nearest.type]+=nearest.type==="wood"?1:1;
 notify(nearest.type==="wood"?"Collected 1 wood.":"Collected 1 stone.");refreshHud();
}
function updatePrompt(){
 let close=resources.some(r=>r.active&&Math.hypot(player.position.x-r.x,player.position.z-r.z)<4.2);
 document.querySelector("#prompt").classList.toggle("hidden",!close);
}

function updateCamera(){
 const target=player.position.clone().add(new THREE.Vector3(0,firstPerson?1.7:1.5,0));
 const distance=firstPerson?0.08:8;
 const offset=new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch)*distance,Math.sin(pitch)*distance+ (firstPerson?0:1.5),Math.cos(yaw)*Math.cos(pitch)*distance);
 camera.position.copy(target).add(offset);camera.lookAt(target);
}
const clock=new THREE.Clock();
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);
 const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
 const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 const move=new THREE.Vector3();
 if(keys.KeyW||keys.ArrowUp)move.add(forward);if(keys.KeyS||keys.ArrowDown)move.sub(forward);if(keys.KeyD||keys.ArrowRight)move.add(right);if(keys.KeyA||keys.ArrowLeft)move.sub(right);
 if(move.lengthSq()>0){move.normalize();const speed=keys.ShiftLeft||keys.ShiftRight?10:6;player.position.addScaledVector(move,speed*dt);player.rotation.y=Math.atan2(move.x,move.z);}
 const dist=Math.hypot(player.position.x,player.position.z);if(dist>44){player.position.x*=44/dist;player.position.z*=44/dist;}
 if(keys.Space&&onGround){velocityY=8;onGround=false;}velocityY-=22*dt;player.position.y+=velocityY*dt;if(player.position.y<=2.25){player.position.y=2.25;velocityY=0;onGround=true;}
 const now=performance.now();if(now-lastSurvival>1000){const seconds=(now-lastSurvival)/1000;stats.hunger=Math.max(0,stats.hunger-.12*seconds);stats.thirst=Math.max(0,stats.thirst-.2*seconds);if(stats.hunger===0||stats.thirst===0)stats.health=Math.max(0,stats.health-.5*seconds);lastSurvival=now;refreshHud();}
 dayClock=(dayClock+dt*1.4)%(24*60);const hours=Math.floor(dayClock/60),minutes=Math.floor(dayClock%60);document.querySelector("#time-label").textContent=`DAY 1 • ${String(hours).padStart(2,"0")}:${String(minutes).padStart(2,"0")}`;
 const sunAngle=(dayClock/1440)*Math.PI*2-Math.PI/2;sun.position.set(Math.cos(sunAngle)*55,Math.max(8,Math.sin(sunAngle)*65),20);sun.intensity=Math.max(.18,Math.sin(sunAngle)*2.1);scene.background.setHSL(.53,.28,Math.max(.12,.55+Math.sin(sunAngle)*.12));scene.fog.color.copy(scene.background);
 updateCamera();updatePrompt();
 if(socket.connected&&now-lastNetwork>80){socket.emit("player:move",{x:player.position.x,y:player.position.y,z:player.position.z,rotation:player.rotation.y});lastNetwork=now;}
 renderer.render(scene,camera);
}
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
refreshHud();notify("Welcome to the island, explorer.");animate();