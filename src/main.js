import * as THREE from 'three';
import './style.css';

// First playable TOUGE prototype. Arcade handling now; replace with a
// suspension/tire-force controller in the physics milestone.
const mount = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101b27);
scene.fog = new THREE.FogExp2(0x101b27, 0.0085);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .1, 700);
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance', preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
mount.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xa9c4df, 0x1b261e, 1.45));
const moon = new THREE.DirectionalLight(0xdce8ff, 2.0);
moon.position.set(-35, 55, 30); moon.castShadow = true;
moon.shadow.mapSize.set(1024,1024); scene.add(moon);
const material = (c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const roadMat=material(0x242a2d,.96), edgeMat=material(0xd0cdbd), grassMat=material(0x263b30), rockMat=material(0x303b40), barkMat=material(0x30251f), leafMat=material(0x142b25);
const points=[
 [0,0,0],[0,0,-32],[13,1,-52],[27,2,-75],[25,3,-99],[5,4,-116],[-18,5,-137],[-27,6,-163],[-12,7,-188],[12,8,-207],[23,9,-232],[8,10,-255],[-16,11,-278],[-22,12,-303],[0,13,-327],[24,14,-350],[27,15,-375],[5,16,-400]
].map(p=>new THREE.Vector3(...p));
const track=new THREE.CatmullRomCurve3(points);
const length=track.getLength();
function frame(t){const p=track.getPointAt(THREE.MathUtils.clamp(t,0,1)),tan=track.getTangentAt(THREE.MathUtils.clamp(t,0,1)).normalize(),side=new THREE.Vector3(-tan.z,0,tan.x).normalize();return {p,tan,side};}
function buildRoad(){
 const n=850,vertices=[],indices=[],marks=[];
 for(let i=0;i<=n;i++){const {p,side}=frame(i/n);for(const w of [-6,6])vertices.push(p.x+side.x*w,p.y+.025,p.z+side.z*w);}
 for(let i=0;i<n;i++){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();
 const road=new THREE.Mesh(g,roadMat);road.receiveShadow=true;scene.add(road);
 const edgePoints=[];for(let i=0;i<=n;i++){const {p,side}=frame(i/n);for(const w of [-5.75,5.75])edgePoints.push(new THREE.Vector3(p.x+side.x*w,p.y+.07,p.z+side.z*w));}
 const eg=new THREE.BufferGeometry().setFromPoints(edgePoints);scene.add(new THREE.LineSegments(eg,new THREE.LineBasicMaterial({color:0xb8b8a9})));
 for(let i=0;i<n;i+=14){const {p,side}=frame(i/n);const dash=new THREE.Mesh(new THREE.BoxGeometry(.12,.035,2.3),edgeMat);dash.position.set(p.x,p.y+.08,p.z);dash.rotation.y=Math.atan2(-side.x,side.z);scene.add(dash);}
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(900,900),grassMat);ground.rotation.x=-Math.PI/2;ground.position.set(0,-.8,-195);ground.receiveShadow=true;scene.add(ground);
}
buildRoad();
function tree(x,z,s){const group=new THREE.Group(),h=4.4*s;const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12*s,.23*s,h,6),barkMat);trunk.position.y=h/2;group.add(trunk);for(let i=0;i<3;i++){const c=new THREE.Mesh(new THREE.ConeGeometry((1.4-i*.18)*s,2.7*s,7),leafMat);c.position.y=h*.55+i*1.08*s;group.add(c);}group.position.set(x,0,z);group.traverse(o=>{if(o.isMesh)o.castShadow=true;});scene.add(group);}
for(let i=0;i<205;i++){const {p,side}=frame(i/205);for(const sign of [-1,1]){const off=10+Math.random()*22,x=p.x+side.x*off*sign,z=p.z+side.z*off*sign;if(Math.random()>.22)tree(x,z,.65+Math.random()*.85);else{const b=new THREE.Mesh(new THREE.DodecahedronGeometry(1.5+Math.random()*1.8),rockMat);b.position.set(x,1,z);b.scale.y=.7;b.castShadow=true;scene.add(b);}}}
for(let i=0;i<15;i++){const hill=new THREE.Mesh(new THREE.ConeGeometry(22+Math.random()*20,55+Math.random()*40,7),rockMat);hill.position.set((Math.random()-.5)*190,20+Math.random()*15,-i*35-25);scene.add(hill);}
for(let i=0;i<26;i++){const {p,side}=frame(i/26),sign=i%2?1:-1,x=p.x+side.x*8*sign,z=p.z+side.z*8*sign;const pole=new THREE.Mesh(new THREE.CylinderGeometry(.045,.07,4.8,6),material(0x5b6264));pole.position.set(x,2.4,z);scene.add(pole);const lamp=new THREE.PointLight(0xffc982,11,17,2);lamp.position.set(x,4.8,z);scene.add(lamp);}

function makeCar(){
 const car=new THREE.Group(),body=material(0x9d2026,.27,.65),glass=material(0x101c24,.17,.5),rubber=material(0x080a0c),rim=material(0xa7afb1,.25,.8);
 const box=(w,h,d,mat,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(0,y,z);m.castShadow=true;car.add(m);return m;};
 box(2.05,.55,4.25,body,.72,0);box(1.9,.16,1.1,body,1.02,-1.45);box(1.65,.68,1.9,glass,1.28,.12);box(1.62,.12,1.3,body,1.66,.1);
 const head=new THREE.Mesh(new THREE.BoxGeometry(1.7,.13,.07),new THREE.MeshBasicMaterial({color:0xfff0d2}));head.position.set(0,.9,-2.15);car.add(head);
 const tail=new THREE.Mesh(new THREE.BoxGeometry(1.65,.12,.07),new THREE.MeshBasicMaterial({color:0xff2525}));tail.position.set(0,.9,2.15);car.add(tail);
 const wheels=[];for(const x of [-1,1])for(const z of [-1.38,1.38]){const pivot=new THREE.Group();pivot.position.set(x*1.03,.47,z);const tire=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.28,18),rubber);tire.rotation.z=Math.PI/2;pivot.add(tire);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.295,12),rim);hub.rotation.z=Math.PI/2;pivot.add(hub);car.add(pivot);wheels.push({pivot,z});}
 car.userData.wheels=wheels;return car;
}
const car=makeCar();scene.add(car);
const state={pos:track.getPointAt(.012),yaw:Math.PI,speed:0,score:0,mode:'free',started:false,paused:true,elapsed:0,camera:0,drifting:false,studio:false,studioYaw:0,studioPitch:.28,studioDistance:10,studioFov:48,studioExposure:1.15,studioDragging:false,lastPointerX:0,lastPointerY:0};
car.position.copy(state.pos);
const keys={},touch={left:false,right:false,gas:false,brake:false,handbrake:false};
addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='Escape')pauseToggle();if(e.code==='KeyC'&&!state.studio)state.camera=(state.camera+1)%3;if(e.code==='KeyP'||e.code==='KeyI')state.studio?exitStudio():enterStudio();if(state.studio){if(e.code==='KeyB')toggleStudioLens();if(e.code==='KeyR')resetStudio();if(e.code==='Equal'||e.code==='NumpadAdd')changeExposure(.1);if(e.code==='Minus'||e.code==='NumpadSubtract')changeExposure(-.1);if(e.code==='KeyH')studioPanel.classList.toggle('minimal');}});
addEventListener('keyup',e=>keys[e.code]=false);
document.querySelectorAll('[data-control]').forEach(b=>{const k=b.dataset.control;const on=e=>{e.preventDefault();touch[k]=true;},off=e=>{e.preventDefault();touch[k]=false;};b.addEventListener('pointerdown',on);['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,off));});
let chosen='free';document.querySelectorAll('.mode').forEach(b=>b.addEventListener('click',()=>{chosen=b.dataset.mode;document.querySelectorAll('.mode').forEach(x=>x.classList.toggle('active',x===b));}));
const intro=document.querySelector('#intro'),hud=document.querySelector('#hud'),pause=document.querySelector('#pause'),studioPanel=document.querySelector('#studio');
function toast(msg){const t=document.querySelector('#toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),1500);}
function start(){state.mode=chosen;state.started=true;state.paused=false;state.elapsed=0;state.score=0;state.speed=0;state.pos=track.getPointAt(.012);state.yaw=Math.PI;car.position.copy(state.pos);car.rotation.set(0,state.yaw,0);intro.classList.add('hidden');pause.classList.add('hidden');hud.classList.remove('hidden');document.querySelector('#modeLabel').textContent=({free:'FREE DRIVE',drift:'DRIFT CHALLENGE',race:'STREET RACE'})[state.mode];toast('SESSION STARTED');}
function pauseToggle(){if(!state.started||state.studio)return;state.paused=!state.paused;pause.classList.toggle('hidden',!state.paused);}
function enterStudio(){if(!state.started)start();state.studio=true;state.paused=true;pause.classList.add('hidden');hud.classList.add('hidden');studioPanel.classList.remove('hidden');state.studioYaw=0;state.studioPitch=.28;state.studioDistance=10;state.studioFov=48;renderer.toneMappingExposure=state.studioExposure;toast('PHOTO STUDIO / READY');}
function exitStudio(){state.studio=false;state.paused=false;studioPanel.classList.add('hidden');hud.classList.remove('hidden');}
function resetStudio(){state.studioYaw=0;state.studioPitch=.28;state.studioDistance=10;state.studioFov=48;camera.fov=48;camera.updateProjectionMatrix();}
function toggleStudioLens(){state.studioFov=state.studioFov===48?28:48;camera.fov=state.studioFov;camera.updateProjectionMatrix();}
function changeExposure(amount){state.studioExposure=THREE.MathUtils.clamp(state.studioExposure+amount,.6,2.2);renderer.toneMappingExposure=state.studioExposure;document.querySelector('#exposureValue').textContent=state.studioExposure.toFixed(2);}
function saveStudioShot(){renderer.render(scene,camera);const a=document.createElement('a');a.download='touge-studio-'+new Date().toISOString().replace(/[:.]/g,'-')+'.png';a.href=renderer.domElement.toDataURL('image/png');a.click();toast('PNG EXPORTED');}
document.querySelector('#startBtn').onclick=start;document.querySelector('#menuBtn').onclick=()=>state.started?pauseToggle():intro.classList.remove('hidden');document.querySelector('#studioBtn').onclick=enterStudio;document.querySelector('#studioExit').onclick=exitStudio;document.querySelector('#saveShot').onclick=saveStudioShot;document.querySelector('#resetStudio').onclick=resetStudio;document.querySelector('#lensToggle').onclick=toggleStudioLens;document.querySelector('#exposureDown').onclick=()=>changeExposure(-.1);document.querySelector('#exposureUp').onclick=()=>changeExposure(.1);document.querySelector('#hideStudioControls').onclick=()=>studioPanel.classList.toggle('minimal');document.querySelector('#resumeBtn').onclick=pauseToggle;document.querySelector('#restartBtn').onclick=start;
document.querySelector('#exitBtn').onclick=()=>{state.started=false;state.paused=true;pause.classList.add('hidden');hud.classList.add('hidden');intro.classList.remove('hidden');};
const down=(...codes)=>codes.some(c=>keys[c]);
function nearestOnTrack(pos){let best={d:Infinity,t:0,p:null};for(let i=0;i<=220;i++){const t=i/220,p=track.getPointAt(t),d=p.distanceTo(pos);if(d<best.d)best={d,t,p};}return best;}
function update(dt){
 if(!state.started||state.paused)return;
 state.elapsed+=dt;
 const gas=down('KeyW','ArrowUp')||touch.gas,brake=down('KeyS','ArrowDown')||touch.brake,left=down('KeyA','ArrowLeft')||touch.left,right=down('KeyD','ArrowRight')||touch.right,hand=down('Space','ShiftLeft')||touch.handbrake;
 const steer=(right?1:0)-(left?1:0),speedRatio=Math.min(Math.abs(state.speed)/18,1);
 state.speed+=gas?22*dt: -5*dt;if(brake)state.speed-=33*dt;state.speed=THREE.MathUtils.clamp(state.speed,-8,state.mode==='race'?47:55);
 state.yaw-=steer*(hand?1.35:1)*(.35+speedRatio*.75)*dt*Math.sign(state.speed||1);
 const forward=new THREE.Vector3(-Math.sin(state.yaw),0,-Math.cos(state.yaw)),side=new THREE.Vector3(forward.z,0,-forward.x);
 state.pos.addScaledVector(forward,state.speed*dt);
 const drifting=hand&&Math.abs(state.speed)>9;state.pos.addScaledVector(side,steer*(drifting?2.5:.18)*state.speed*dt*.12);
 const near=nearestOnTrack(state.pos);if(near.d>5.2){state.speed*=Math.pow(.94,dt*60);state.pos.lerp(near.p,.02);}if(near.d>9)state.speed*=.92;
 car.position.copy(state.pos);car.rotation.y=state.yaw;car.rotation.z=THREE.MathUtils.damp(car.rotation.z,-steer*(drifting?.12:.025),.9,dt);
 car.userData.wheels.forEach(w=>{w.pivot.rotation.y=w.z<0?steer*.38:0;});
 if(drifting&&Math.abs(steer)>.1)state.score+=Math.round(Math.abs(state.speed)*Math.abs(steer)*dt*12);
 document.querySelector('#speed').textContent=String(Math.round(Math.abs(state.speed)*3.6)).padStart(3,'0');
 document.querySelector('#score').textContent=String(state.score).padStart(6,'0');
 document.querySelector('#gear').textContent=String(Math.max(1,Math.min(6,Math.floor(Math.abs(state.speed)/8)+1)));
 document.querySelector('#timer').textContent='TIME '+new Date(state.elapsed*1000).toISOString().slice(14,19);
 document.querySelector('#driftTag').classList.toggle('on',drifting&&Math.abs(steer)>.1);
}
const cameraOffsets=[new THREE.Vector3(0,4.2,9.5),new THREE.Vector3(0,2.3,5.8),new THREE.Vector3(0,8,14)];
const clock=new THREE.Clock();
renderer.setAnimationLoop(()=>{const dt=Math.min(clock.getDelta(),.04);update(dt);if(state.studio){const cp=Math.cos(state.studioPitch),sp=Math.sin(state.studioPitch),sy=Math.sin(state.studioYaw),cy=Math.cos(state.studioYaw);const target=car.position.clone().add(new THREE.Vector3(0,1,0));const desired=target.clone().add(new THREE.Vector3(sy*cp*state.studioDistance,sp*state.studioDistance,cy*cp*state.studioDistance));camera.position.lerp(desired,.16);camera.lookAt(target);camera.fov=state.studioFov;camera.updateProjectionMatrix();}else{const offset=cameraOffsets[state.camera].clone().applyAxisAngle(new THREE.Vector3(0,1,0),state.yaw-Math.PI);camera.position.lerp(car.position.clone().add(offset),.12);const look=car.position.clone().add(new THREE.Vector3(0,1.1,0)).add(new THREE.Vector3(-Math.sin(state.yaw),0,-Math.cos(state.yaw)).multiplyScalar(5));camera.lookAt(look);}renderer.render(scene,camera);});
renderer.domElement.addEventListener('pointerdown',e=>{if(!state.studio)return;state.studioDragging=true;state.lastPointerX=e.clientX;state.lastPointerY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});renderer.domElement.addEventListener('pointermove',e=>{if(!state.studio||!state.studioDragging)return;const dx=e.clientX-state.lastPointerX,dy=e.clientY-state.lastPointerY;state.lastPointerX=e.clientX;state.lastPointerY=e.clientY;state.studioYaw-=dx*.006;state.studioPitch=THREE.MathUtils.clamp(state.studioPitch+dy*.004,-.05,1.15);});renderer.domElement.addEventListener('pointerup',()=>state.studioDragging=false);renderer.domElement.addEventListener('pointercancel',()=>state.studioDragging=false);renderer.domElement.addEventListener('wheel',e=>{if(!state.studio)return;e.preventDefault();state.studioDistance=THREE.MathUtils.clamp(state.studioDistance+e.deltaY*.012,4,24);},{passive:false});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));});
