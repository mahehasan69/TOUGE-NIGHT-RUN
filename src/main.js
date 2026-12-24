import * as THREE from 'three';
import './style.css';

// First playable TOUGE prototype. Arcade handling now; replace with a
// suspension/tire-force controller in the physics milestone.
const mount = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080d1b);
scene.fog = new THREE.FogExp2(0x10101f, 0.0105);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .1, 700);
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance', preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
mount.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0x7386b8, 0x11101c, .82));
scene.add(new THREE.AmbientLight(0x263050,.42));
const moon = new THREE.DirectionalLight(0x9eb8ff, 1.05);
moon.position.set(-35, 55, 30); moon.castShadow = true;
moon.shadow.mapSize.set(1024,1024); scene.add(moon);
const material = (c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const roadMat=new THREE.MeshPhysicalMaterial({color:0x303744,roughness:.3,metalness:.28,clearcoat:1,clearcoatRoughness:.12}), edgeMat=material(0x8b9bb0,.38,.35), grassMat=material(0x111522), rockMat=material(0x202538), barkMat=material(0x30251f), leafMat=material(0x142b25);
const points=[
 [0,0,0],[0,0,-32],[13,1,-52],[27,2,-75],[25,3,-99],[5,4,-116],[-18,5,-137],[-27,6,-163],[-12,7,-188],[12,8,-207],[23,9,-232],[8,10,-255],[-16,11,-278],[-22,12,-303],[0,13,-327],[24,14,-350],[27,15,-375],[5,16,-400]
].map(p=>new THREE.Vector3(...p));
const track=new THREE.CatmullRomCurve3(points);
const length=track.getLength();
function frame(t){const p=track.getPointAt(THREE.MathUtils.clamp(t,0,1)),tan=track.getTangentAt(THREE.MathUtils.clamp(t,0,1)).normalize(),side=new THREE.Vector3(-tan.z,0,tan.x).normalize();return {p,tan,side};}
function buildRoad(){
 const n=850,vertices=[],indices=[],leftEdge=[],rightEdge=[],centerMarks=[];
 for(let i=0;i<=n;i++){
  const {p,side}=frame(i/n);
  const l=new THREE.Vector3(p.x-side.x*7.2,p.y+.035,p.z-side.z*7.2);
  const r=new THREE.Vector3(p.x+side.x*7.2,p.y+.035,p.z+side.z*7.2);
  vertices.push(l.x,l.y,l.z,r.x,r.y,r.z);leftEdge.push(l.clone().setY(p.y+.075));rightEdge.push(r.clone().setY(p.y+.075));
 }
 for(let i=0;i<n;i++){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();
 const road=new THREE.Mesh(g,roadMat);road.receiveShadow=true;road.castShadow=false;scene.add(road);
 const edgeMatLine=new THREE.LineBasicMaterial({color:0xd3d8d9,transparent:true,opacity:.82});
 scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(leftEdge),edgeMatLine));
 scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(rightEdge),edgeMatLine));
 // Broken white lane divider follows the road tangent, never crosses the carriageway.
 for(let i=0;i<n;i+=30){
  const {p,tan}=frame((i+7)/n),dash=new THREE.Mesh(new THREE.BoxGeometry(.13,.035,5.2),new THREE.MeshBasicMaterial({color:0xb8c6cf}));
  dash.position.set(p.x,p.y+.09,p.z);dash.rotation.y=Math.atan2(tan.x,tan.z);scene.add(dash);
 }
 const shoulderMat=new THREE.MeshStandardMaterial({color:0x252b36,roughness:.78,metalness:.12});
 for(const sign of [-1,1]){
  const railPoints=[];
  for(let i=0;i<=n;i++){const {p,side}=frame(i/n);railPoints.push(new THREE.Vector3(p.x+side.x*8.1*sign,p.y+.65,p.z+side.z*8.1*sign));}
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(railPoints),new THREE.LineBasicMaterial({color:0x566273,transparent:true,opacity:.7})));
  for(let i=0;i<n;i+=18){const {p,side}=frame(i/n),post=new THREE.Mesh(new THREE.BoxGeometry(.12,.85,.12),shoulderMat);post.position.set(p.x+side.x*8.1*sign,p.y+.42,p.z+side.z*8.1*sign);scene.add(post);}
 }
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(900,900),grassMat);ground.rotation.x=-Math.PI/2;ground.position.set(0,-.8,-195);ground.receiveShadow=true;scene.add(ground);
}
buildRoad();
function tree(x,z,s){const group=new THREE.Group(),h=4.4*s;const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12*s,.23*s,h,6),barkMat);trunk.position.y=h/2;group.add(trunk);for(let i=0;i<3;i++){const c=new THREE.Mesh(new THREE.ConeGeometry((1.4-i*.18)*s,2.7*s,7),leafMat);c.position.y=h*.55+i*1.08*s;group.add(c);}group.position.set(x,0,z);group.traverse(o=>{if(o.isMesh)o.castShadow=true;});scene.add(group);}

const buildingMats=[0x171b30,0x202039,0x151d2b,0x282039].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.82,metalness:.18}));
const windowCanvas=document.createElement('canvas');windowCanvas.width=128;windowCanvas.height=256;const wctx=windowCanvas.getContext('2d');wctx.fillStyle='#101629';wctx.fillRect(0,0,128,256);for(let y=10;y<250;y+=27)for(let x=8;x<124;x+=25){if(Math.random()>.22){wctx.fillStyle=Math.random()>.55?'#59d9ff':'#e8b96b';wctx.globalAlpha=.45+Math.random()*.5;wctx.fillRect(x,y,13,17);}}wctx.globalAlpha=1;const windowTexture=new THREE.CanvasTexture(windowCanvas);windowTexture.colorSpace=THREE.SRGBColorSpace;const windowMat=new THREE.MeshBasicMaterial({map:windowTexture});
const signMats=[0xff3c9e,0x35dfff,0xc8ff58,0xffa34d].map(c=>new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:2.4,roughness:.35}));
const cityGround=new THREE.Mesh(new THREE.PlaneGeometry(1000,1000),new THREE.MeshStandardMaterial({color:0x101522,roughness:.38,metalness:.22}));cityGround.rotation.x=-Math.PI/2;cityGround.position.set(0,-.72,-190);cityGround.receiveShadow=true;scene.add(cityGround);
for(let i=0;i<48;i++){
 const {p,side,tan}=frame((i+.35)/49);
 for(const sign of [-1,1]){
  const width=7+Math.random()*7,depth=8+Math.random()*8,height=10+Math.random()*24,offset=13+Math.random()*13;
  const b=new THREE.Group(),shell=new THREE.Mesh(new THREE.BoxGeometry(width,height,depth),buildingMats[i%buildingMats.length]);shell.position.y=height/2-.5;shell.castShadow=true;shell.receiveShadow=true;b.add(shell);
  const face=new THREE.Mesh(new THREE.BoxGeometry(width*.78,height*.68,.12),new THREE.MeshBasicMaterial({color:0x111827}));face.position.set(0,height*.53,sign>0?-depth/2-.07:depth/2+.07);b.add(face);
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(width*.72,height*.62),windowMat);glass.position.set(0,height*.53,sign>0?-depth/2-.17:depth/2+.17);if(sign<0)glass.rotation.y=Math.PI;b.add(glass);
  const board=new THREE.Mesh(new THREE.BoxGeometry(width*.72,1.25,.22),signMats[(i+(sign>0?1:0))%signMats.length]);board.position.set(0,Math.min(height-2,5.3),sign>0?-depth/2-.27:depth/2+.27);b.add(board);
  b.position.set(p.x+side.x*offset*sign,0,p.z+side.z*offset*sign);b.rotation.y=Math.atan2(-tan.x,-tan.z)+(sign>0?0:Math.PI);scene.add(b);
 }
}
for(let i=0;i<24;i++){const h=25+Math.random()*48,w=10+Math.random()*13,tower=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),buildingMats[i%4]);tower.position.set((Math.random()-.5)*170,h/2-1,-i*18-35);scene.add(tower);}
const poleMat=material(0x394258,.35,.65);
for(let i=0;i<38;i++){const {p,side}=frame(i/39),sign=i%2?1:-1,x=p.x+side.x*8.2*sign,z=p.z+side.z*8.2*sign,pole=new THREE.Mesh(new THREE.CylinderGeometry(.045,.07,5.2,6),poleMat);pole.position.set(x,2.6,z);scene.add(pole);const glow=new THREE.PointLight(i%2?0x36cfff:0xff4da6,5,22,2);glow.position.set(x,4.8,z);scene.add(glow);}
for(let i=0;i<18;i++){const {p,side}=frame(i/19),puddle=new THREE.Mesh(new THREE.CircleGeometry(1.6+Math.random()*2.8,20),new THREE.MeshBasicMaterial({color:i%2?0x15334c:0x321b39,transparent:true,opacity:.28,depthWrite:false}));puddle.rotation.x=-Math.PI/2;puddle.scale.set(1,.35,1);puddle.position.set(p.x+side.x*(Math.random()*5-2.5),p.y+.055,p.z);scene.add(puddle);}


function makeCar(paint=0x9d2026){
 const car=new THREE.Group(),body=material(paint,.22,.62),glass=material(0x172b3b,.12,.7),rubber=material(0x07090c),rim=material(0xb6c4ce,.22,.86),dark=material(0x111820,.35,.5);
 const box=(w,h,d,mat,y,z,x=0)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;car.add(m);return m;};
 box(2.02,.48,4.18,body,.72,0);box(1.82,.13,1.18,body,.98,-1.43);box(1.84,.14,1.05,body,.98,1.42);
 const cabin=box(1.62,.68,1.88,glass,1.27,.08);cabin.scale.y=.9;
 box(1.55,.09,1.15,body,1.64,.12);box(1.8,.09,.2,dark,.48,-1.98);box(1.8,.09,.2,dark,.48,1.98);
 box(1.9,.1,.34,body,.55,-2.03);box(1.9,.1,.34,body,.55,2.03);
 box(1.82,.1,.35,body,1.22,1.92);
 for(const x of [-.69,.69]){box(.48,.12,.07,material(0xf5f0d9,.2),.91,-2.12,x);box(.46,.12,.07,material(0xff263f,.2),.9,2.12,x);}
 const wheels=[];
 for(const x of [-1,1])for(const z of [-1.38,1.38]){
  const suspension=new THREE.Group();suspension.position.set(x*1.02,.48,z);
  const tire=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.3,24),rubber);tire.rotation.z=Math.PI/2;suspension.add(tire);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.245,.245,.315,16),rim);hub.rotation.z=Math.PI/2;suspension.add(hub);
  const spokes=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.32,8),dark);spokes.rotation.z=Math.PI/2;suspension.add(spokes);
  car.add(suspension);wheels.push({pivot:suspension,z,restY:.48,phase:Math.random()*6});
 }
 for(const x of [-.68,.68]){const light=new THREE.SpotLight(0xe8f4ff,25,42,.34,.6,1.5);light.position.set(x,.9,-2.02);light.target.position.set(x,.12,-22);car.add(light,light.target);}
 car.userData.wheels=wheels;car.userData.body=car;return car;
}
const car=makeCar(0x9d2026);scene.add(car);
const traffic=[];
for(let i=0;i<5;i++){const rival=i===4,vehicle=makeCar([0xd9e0e8,0x202a38,0xe2a42d,0x4c9caa,0x5b63e8][i]);vehicle.scale.setScalar(rival?1.03:.88);scene.add(vehicle);traffic.push({car:vehicle,t:.09+i*.155,lane:(i%2?2.5:-2.5),speed:rival?24:12+i*1.7,rival});}

// Race gates: visible, ordered checkpoints along the circuit.
const raceCheckpoints=[.13,.28,.43,.58,.73,.88];
const checkpointObjects=[];
raceCheckpoints.forEach((t,i)=>{
 const {p,side}=frame(t),gate=new THREE.Group();
 for(const sign of [-1,1]){const post=new THREE.Mesh(new THREE.BoxGeometry(.24,3.8,.24),new THREE.MeshStandardMaterial({color:0x42dfff,emissive:0x159ac0,emissiveIntensity:1.7}));post.position.set(side.x*6.25*sign,1.9,side.z*6.25*sign);gate.add(post);}
 const beam=new THREE.Mesh(new THREE.BoxGeometry(12.5,.2,.22),new THREE.MeshStandardMaterial({color:0x42dfff,emissive:0x159ac0,emissiveIntensity:1.8}));beam.position.y=3.8;gate.add(beam);
 gate.position.copy(p);gate.rotation.y=Math.atan2(-frame(t).tan.x,-frame(t).tan.z);scene.add(gate);checkpointObjects.push(gate);
});
const state={pos:track.getPointAt(.012),yaw:0,speed:0,velocity:new THREE.Vector3(),score:0,mode:'free',started:false,paused:true,elapsed:0,camera:0,drifting:false,slip:0,bodyBounce:0,raceCountdown:3,checkpoint:0,raceFinished:false,studio:false,studioYaw:0,studioPitch:.28,studioDistance:10,studioFov:48,studioExposure:1.15,studioDragging:false,lastPointerX:0,lastPointerY:0};
car.position.copy(state.pos);
const keys={},touch={left:false,right:false,gas:false,brake:false,handbrake:false};
addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='Escape')pauseToggle();if(e.code==='KeyC'&&!state.studio)state.camera=(state.camera+1)%3;if(e.code==='KeyP'||e.code==='KeyI')state.studio?exitStudio():enterStudio();if(state.studio){if(e.code==='KeyB')toggleStudioLens();if(e.code==='KeyR')resetStudio();if(e.code==='Equal'||e.code==='NumpadAdd')changeExposure(.1);if(e.code==='Minus'||e.code==='NumpadSubtract')changeExposure(-.1);if(e.code==='KeyH')studioPanel.classList.toggle('minimal');}});
addEventListener('keyup',e=>keys[e.code]=false);
document.querySelectorAll('[data-control]').forEach(b=>{const k=b.dataset.control;const on=e=>{e.preventDefault();touch[k]=true;},off=e=>{e.preventDefault();touch[k]=false;};b.addEventListener('pointerdown',on);['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,off));});
let chosen='free';document.querySelectorAll('.mode').forEach(b=>b.addEventListener('click',()=>{chosen=b.dataset.mode;document.querySelectorAll('.mode').forEach(x=>x.classList.toggle('active',x===b));}));
const intro=document.querySelector('#intro'),hud=document.querySelector('#hud'),pause=document.querySelector('#pause'),studioPanel=document.querySelector('#studio');
function toast(msg){const t=document.querySelector('#toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),1500);}
function start(){state.mode=chosen;state.started=true;state.paused=false;state.elapsed=0;state.score=0;state.speed=0;state.velocity.set(0,0,0);state.slip=0;state.drifting=false;state.checkpoint=0;state.raceFinished=false;state.raceCountdown=state.mode==='race'?3:0;document.querySelector('#raceStatus').textContent=state.mode==='race'?'3':'';state.pos=track.getPointAt(.012);state.yaw=0;car.position.copy(state.pos);car.rotation.set(0,state.yaw,0);intro.classList.add('hidden');pause.classList.add('hidden');hud.classList.remove('hidden');document.querySelector('#modeLabel').textContent=({free:'FREE DRIVE',drift:'DRIFT CHALLENGE',race:'STREET RACE'})[state.mode];toast('SESSION STARTED');}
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
 const steer=(right?1:0)-(left?1:0),speedAbs=Math.abs(state.speed),speedRatio=THREE.MathUtils.clamp(speedAbs/32,0,1);
 if(state.mode==='race'&&state.raceCountdown>0){state.raceCountdown=Math.max(0,state.raceCountdown-dt);state.speed=0;document.querySelector('#raceStatus').textContent=state.raceCountdown>0?String(Math.ceil(state.raceCountdown)):'GO!';}
 else {
  const throttle=gas?27:0,braking=brake?42:0;
  state.speed+=throttle*dt;state.speed-=braking*dt;
  if(!gas&&!brake)state.speed*=Math.pow(.986,dt*60);
  state.speed=THREE.MathUtils.clamp(state.speed,-8,state.mode==='race'?52:58);
  // Bicycle-style yaw response plus a velocity vector: handbrake reduces rear grip
  // and lets the car carry lateral momentum through the corner.
  const movingSign=Math.sign(state.speed||1),yawResponse=(.18+speedRatio*1.25);
  state.yaw-=steer*yawResponse*dt*movingSign*(hand?1.42:1);
  const forward=new THREE.Vector3(-Math.sin(state.yaw),0,-Math.cos(state.yaw));
  const side=new THREE.Vector3(forward.z,0,-forward.x);
  const grip=hand?.91:.84;
  const targetVelocity=forward.clone().multiplyScalar(state.speed);
  const lateral=state.velocity.dot(side);
  state.velocity.addScaledVector(side,-lateral*(1-grip)*dt*8);
  state.velocity.lerp(targetVelocity,THREE.MathUtils.clamp((hand?.7:2.8)*dt,0,1));
  if(hand&&speedAbs>8&&Math.abs(steer)>.05)state.velocity.addScaledVector(side,steer*speedAbs*.42*dt);
  state.pos.addScaledVector(state.velocity,dt);
  state.slip=THREE.MathUtils.damp(state.slip,Math.atan2(lateral,Math.max(2,speedAbs)),3.5,dt);
  state.drifting=speedAbs>10&&Math.abs(state.slip)>.13&&Math.abs(steer)>.08;
  if(state.drifting)state.score+=Math.round(speedAbs*Math.abs(state.slip)*dt*24);
  const near=nearestOnTrack(state.pos);
  if(near.d>5.6){state.velocity.lerp(new THREE.Vector3(),THREE.MathUtils.clamp(dt*.9,0,1));state.pos.lerp(near.p,.035);state.speed*=Math.pow(.96,dt*60);}
  if(near.d>9)state.speed*=Math.pow(.9,dt*60);
  // Checkpoint order and finish state are driven by progress along the actual circuit.
  if(state.mode==='race'&&!state.raceFinished&&state.raceCountdown<=0){
   const next=raceCheckpoints[state.checkpoint];
   if(next!==undefined&&near.t>=next-.012){state.checkpoint++;document.querySelector('#raceStatus').textContent=state.checkpoint+'/'+raceCheckpoints.length+' CHECKPOINTS';toast('CHECKPOINT '+state.checkpoint);}
   if(state.checkpoint>=raceCheckpoints.length&&near.t>=.965){state.raceFinished=true;state.speed=0;document.querySelector('#raceStatus').textContent='FINISH';toast('RACE COMPLETE');}
  }
 }
 traffic.forEach(v=>{v.t+=v.speed*dt/length;if(v.t>.965)v.t=.045;const f=frame(v.t),p=f.p.clone().addScaledVector(f.side,v.lane);v.car.position.set(p.x,p.y+.03,p.z);v.car.rotation.y=Math.atan2(-f.tan.x,-f.tan.z);if(state.mode==='race'&&v.rival)v.t+=.009*dt;const gap=v.car.position.distanceTo(car.position);if(gap<2.6&&Math.abs(state.speed)>4){state.speed*=.91;state.velocity.multiplyScalar(.88);}});
 car.position.copy(state.pos);car.rotation.y=state.yaw-state.slip*.48;
 const cornerLoad=THREE.MathUtils.clamp(steer*speedRatio,-1,1);
 car.rotation.z=THREE.MathUtils.damp(car.rotation.z,-cornerLoad*.105-(state.drifting?steer*.055:0),4.2,dt);
 state.bodyBounce=THREE.MathUtils.damp(state.bodyBounce,Math.sin(state.elapsed*17)*.025+Math.abs(cornerLoad)*.035,5,dt);
 car.position.y+=state.bodyBounce;
 car.userData.wheels.forEach(w=>{w.pivot.rotation.y=w.z<0?steer*.34:0;w.pivot.position.y=w.restY+Math.sin(state.elapsed*speedAbs*.16+w.phase)*.018-Math.abs(cornerLoad)*.035;});
 document.querySelector('#speed').textContent=String(Math.round(Math.abs(state.speed)*3.6)).padStart(3,'0');
 document.querySelector('#score').textContent=String(state.score).padStart(6,'0');
 document.querySelector('#gear').textContent=String(Math.max(1,Math.min(6,Math.floor(Math.abs(state.speed)/8)+1)));
 document.querySelector('#timer').textContent='TIME '+new Date(state.elapsed*1000).toISOString().slice(14,19);
 document.querySelector('#driftTag').classList.toggle('on',state.drifting);
}
const cameraOffsets=[new THREE.Vector3(0,5.6,12.8),new THREE.Vector3(0,2.8,6.8),new THREE.Vector3(0,10.5,18)];
const clock=new THREE.Clock();
renderer.setAnimationLoop(()=>{const dt=Math.min(clock.getDelta(),.04);update(dt);if(state.studio){const cp=Math.cos(state.studioPitch),sp=Math.sin(state.studioPitch),sy=Math.sin(state.studioYaw),cy=Math.cos(state.studioYaw);const target=car.position.clone().add(new THREE.Vector3(0,1,0));const desired=target.clone().add(new THREE.Vector3(sy*cp*state.studioDistance,sp*state.studioDistance,cy*cp*state.studioDistance));camera.position.lerp(desired,.16);camera.lookAt(target);camera.fov=state.studioFov;camera.updateProjectionMatrix();}else{const offset=cameraOffsets[state.camera].clone().applyAxisAngle(new THREE.Vector3(0,1,0),state.yaw);camera.position.lerp(car.position.clone().add(offset),.12);const look=car.position.clone().add(new THREE.Vector3(0,1.1,0)).add(new THREE.Vector3(-Math.sin(state.yaw),0,-Math.cos(state.yaw)).multiplyScalar(5));camera.lookAt(look);}renderer.render(scene,camera);});
renderer.domElement.addEventListener('pointerdown',e=>{if(!state.studio)return;state.studioDragging=true;state.lastPointerX=e.clientX;state.lastPointerY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});renderer.domElement.addEventListener('pointermove',e=>{if(!state.studio||!state.studioDragging)return;const dx=e.clientX-state.lastPointerX,dy=e.clientY-state.lastPointerY;state.lastPointerX=e.clientX;state.lastPointerY=e.clientY;state.studioYaw-=dx*.006;state.studioPitch=THREE.MathUtils.clamp(state.studioPitch+dy*.004,-.05,1.15);});renderer.domElement.addEventListener('pointerup',()=>state.studioDragging=false);renderer.domElement.addEventListener('pointercancel',()=>state.studioDragging=false);renderer.domElement.addEventListener('wheel',e=>{if(!state.studio)return;e.preventDefault();state.studioDistance=THREE.MathUtils.clamp(state.studioDistance+e.deltaY*.012,4,24);},{passive:false});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));});
