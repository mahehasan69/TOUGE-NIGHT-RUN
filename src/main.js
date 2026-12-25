import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import './style.css';
import { loadTokyoMap } from './tokyo.js';
import { addPlateauCity, updatePlateauCity } from './plateau.js';
import { startAudio, updateAudio, toggleSound, playHorn } from './audio.js';
import { createQAAgent } from './qa-agent.js';
window.addEventListener('error',e=>{console.error('GAME RUNTIME ERROR',e.error||e.message);let box=document.querySelector('#runtimeError');if(!box){box=document.createElement('div');box.id='runtimeError';document.body.appendChild(box);}box.textContent='GAME ERROR: '+(e.message||'Unknown runtime error');box.style.cssText='position:fixed;z-index:99;left:12px;right:12px;bottom:12px;padding:14px;background:#4a1018;color:white;font:13px monospace;border:1px solid #ff6878';});
window.addEventListener('unhandledrejection',e=>{console.error('GAME PROMISE ERROR',e.reason);let box=document.querySelector('#runtimeError');if(!box){box=document.createElement('div');box.id='runtimeError';document.body.appendChild(box);}box.textContent='GAME ERROR: '+(e.reason?.message||String(e.reason));box.style.cssText='position:fixed;z-index:99;left:12px;right:12px;bottom:12px;padding:14px;background:#4a1018;color:white;font:13px monospace;border:1px solid #ff6878';});

// First playable TOUGE prototype. Arcade handling now; replace with a
// suspension/tire-force controller in the physics milestone.
const qaAgent = createQAAgent({ version: 'qa-agent-1', endpoint: '/api/qa-report' });
const mount = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x14283a);
scene.fog = new THREE.FogExp2(0x263c50, 0.0018);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .1, 700);
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance', preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.48;
mount.appendChild(renderer.domElement);
const composer=new EffectComposer(renderer);
composer.addPass(new RenderPass(scene,camera));
const bloomPass=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.32,.48,.82);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());
const hemiLight = new THREE.HemisphereLight(0xb9d8f0, 0x46515b, 1.7); scene.add(hemiLight);
const ambientLight = new THREE.AmbientLight(0x829bb4,1.0); scene.add(ambientLight);
const moon = new THREE.DirectionalLight(0xc4d9ff, 1.35);
moon.position.set(-35, 55, 30); moon.castShadow = true;
moon.shadow.mapSize.set(1024,1024); scene.add(moon);
const material = (c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const asphaltCanvas=document.createElement('canvas');asphaltCanvas.width=1024;asphaltCanvas.height=1024;const actx=asphaltCanvas.getContext('2d');
actx.fillStyle='#343b43';actx.fillRect(0,0,1024,1024);
// Broad, subtle aggregate variation so the road reads as asphalt rather than flat noise.
for(let layer=0;layer<3;layer++){const step=[34,12,3][layer],alpha=[.13,.11,.16][layer];for(let y=0;y<1024;y+=step)for(let x=0;x<1024;x+=step){const n=Math.random();actx.fillStyle=n>.5?'rgba(190,199,204,'+(n*alpha)+')':'rgba(4,9,15,'+((1-n)*alpha)+')';actx.fillRect(x+(Math.random()*step*.35),y+(Math.random()*step*.35),step*(.35+Math.random()),step*(.35+Math.random()));}}
// Longitudinal tyre polish and worn wheel paths.
for(const x of [330,690]){const grad=actx.createLinearGradient(x-90,0,x+90,0);grad.addColorStop(0,'rgba(8,13,19,0)');grad.addColorStop(.5,'rgba(8,13,19,.24)');grad.addColorStop(1,'rgba(8,13,19,0)');actx.fillStyle=grad;actx.fillRect(x-90,0,180,1024);}
// Repaired asphalt patches and faint aggregate seams.
for(let i=0;i<34;i++){const x=Math.random()*1024,y=Math.random()*1024,w=35+Math.random()*150,h=20+Math.random()*100;actx.fillStyle='rgba(8,14,20,'+(0.08+Math.random()*.12)+')';actx.fillRect(x,y,w,h);actx.strokeStyle='rgba(175,184,190,.07)';actx.lineWidth=1+Math.random()*2;actx.strokeRect(x,y,w,h);}
// Fine cracks, kept sparse and low contrast.
for(let i=0;i<95;i++){let x=Math.random()*1024,y=Math.random()*1024;actx.strokeStyle='rgba(5,9,14,'+(0.12+Math.random()*.16)+')';actx.lineWidth=.5+Math.random()*1.2;actx.beginPath();actx.moveTo(x,y);for(let j=0;j<3;j++){x+=(Math.random()-.5)*34;y+=(Math.random()-.5)*42;actx.lineTo(x,y);}actx.stroke();}
// Irregular rain-darkened puddle patches with soft edges.
for(let i=0;i<42;i++){const x=35+Math.random()*954,y=Math.random()*1024,rx=8+Math.random()*42,ry=4+Math.random()*18;const grd=actx.createRadialGradient(x,y,1,x,y,Math.max(rx,ry));grd.addColorStop(0,'rgba(5,12,20,.46)');grd.addColorStop(.65,'rgba(8,16,25,.24)');grd.addColorStop(1,'rgba(8,16,25,0)');actx.fillStyle=grd;actx.beginPath();actx.ellipse(x,y,rx,ry,Math.random()*.3,0,Math.PI*2);actx.fill();}
for(let i=0;i<18000;i++){const v=100+Math.random()*110;actx.fillStyle='rgba('+v+','+v+','+(v+5)+','+(Math.random()*.11)+')';const x=Math.random()*1024,y=Math.random()*1024,r=Math.random()*1.3+.2;actx.fillRect(x,y,r,r);}
const asphaltTexture=new THREE.CanvasTexture(asphaltCanvas);asphaltTexture.wrapS=asphaltTexture.wrapT=THREE.RepeatWrapping;asphaltTexture.repeat.set(1,42);asphaltTexture.colorSpace=THREE.SRGBColorSpace;asphaltTexture.anisotropy=8;
const roadMat=new THREE.MeshPhysicalMaterial({color:0x858d96,map:asphaltTexture,bumpMap:asphaltTexture,bumpScale:.035,roughness:.24,metalness:.08,clearcoat:.82,clearcoatRoughness:.12});
const edgeMat=material(0x8b9bb0,.38,.35), grassMat=material(0x111522), rockMat=material(0x202538), barkMat=material(0x30251f), leafMat=material(0x142b25);
let points=[
 [0,0,0],[0,0,-32],[13,1,-52],[27,2,-75],[25,3,-99],[5,4,-116],[-18,5,-137],[-27,6,-163],[-12,7,-188],[12,8,-207],[23,9,-232],[8,10,-255],[-16,11,-278],[-22,12,-303],[0,13,-327],[24,14,-350],[27,15,-375],[5,16,-400]
].map(p=>new THREE.Vector3(...p));
let track=new THREE.CatmullRomCurve3(points);
let length=track.getLength();
function frame(t){const p=track.getPointAt(THREE.MathUtils.clamp(t,0,1)),tan=track.getTangentAt(THREE.MathUtils.clamp(t,0,1)).normalize(),side=new THREE.Vector3(-tan.z,0,tan.x).normalize();return {p,tan,side};}
function buildRoad(){
 const n=1100,vertices=[],uvs=[],indices=[],leftEdge=[],rightEdge=[];
 for(let i=0;i<=n;i++){
  const {p,side}=frame(i/n),l=p.clone().addScaledVector(side,-7.2),r=p.clone().addScaledVector(side,7.2);
  l.y+=.035;r.y+=.035;vertices.push(l.x,l.y,l.z,r.x,r.y,r.z);uvs.push(0,i/n*42,1,i/n*42);
  leftEdge.push(l.clone().setY(p.y+.065));rightEdge.push(r.clone().setY(p.y+.065));
 }
 for(let i=0;i<n;i++){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();
 const road=new THREE.Mesh(g,roadMat);road.receiveShadow=true;scene.add(road);
 // Continuous painted edge lines and a raised, worn shoulder on both sides.
 function ribbon(offset,width,y,mat){
  const v=[],idx=[];
  for(let i=0;i<=n;i++){const {p,side}=frame(i/n),a=p.clone().addScaledVector(side,offset-width/2),b=p.clone().addScaledVector(side,offset+width/2);a.y+=y;b.y+=y;v.push(a.x,a.y,a.z,b.x,b.y,b.z);}
  for(let i=0;i<n;i++){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,mat);mesh.receiveShadow=true;scene.add(mesh);
 }
 const paint=new THREE.MeshStandardMaterial({color:0xd5d8d4,roughness:.58,metalness:.04,emissive:0x202326,emissiveIntensity:.12});
 const shoulder=new THREE.MeshStandardMaterial({color:0x343b43,roughness:.86,metalness:.06});
 const curb=new THREE.MeshStandardMaterial({color:0x777d80,roughness:.72,metalness:.08});
 ribbon(-6.88,.22,.075,paint);ribbon(6.88,.22,.075,paint);
 ribbon(-7.95,1.25,.012,shoulder);ribbon(7.95,1.25,.012,shoulder);
 ribbon(-8.62,.12,.06,curb);ribbon(8.62,.12,.06,curb);
 // Faint longitudinal tyre-wear bands catch the lamps in the wet surface.
 const wear=new THREE.MeshStandardMaterial({color:0x171e27,roughness:.3,metalness:.12,transparent:true,opacity:.32,depthWrite:false});
 ribbon(-2.05,.72,.052,wear);ribbon(2.05,.72,.052,wear);
 // Broken white centre marking, built as one buffer instead of hundreds of draw calls.
 const mv=[],mi=[];let cursor=0;
 for(let i=10;i<n;i+=34){const {p,side}=frame((i+7)/n),a=p.clone().addScaledVector(side,-.075),b=p.clone().addScaledVector(side,.075);a.y+=.095;b.y+=.095;const fwd=frame((i+7)/n).tan.clone().multiplyScalar(4.4);const c=a.clone().add(fwd),d=b.clone().add(fwd);mv.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,d.x,d.y,d.z);mi.push(cursor,cursor+1,cursor+2,cursor+1,cursor+3,cursor+2);cursor+=4;}
 const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.Float32BufferAttribute(mv,3));mg.setIndex(mi);mg.computeVertexNormals();scene.add(new THREE.Mesh(mg,new THREE.MeshStandardMaterial({color:0xe1e2dc,roughness:.55,metalness:.02,emissive:0x17191a})));
 // Reflective cat-eye road studs and short curb reflectors.
 const studMat=new THREE.MeshBasicMaterial({color:0xb8d8e8});
 for(let i=12;i<n;i+=22){const {p,side}=frame(i/n);for(const sign of [-1,1]){const stud=new THREE.Mesh(new THREE.BoxGeometry(.12,.035,.22),studMat);stud.position.copy(p).addScaledVector(side,sign*6.55);stud.position.y=p.y+.085;scene.add(stud);}}
 const railMat=new THREE.MeshStandardMaterial({color:0x697681,roughness:.38,metalness:.72});
 for(const sign of [-1,1]){
  const railPoints=[];
  for(let i=0;i<=n;i++){const {p,side}=frame(i/n);railPoints.push(p.clone().addScaledVector(side,8.9*sign).setY(p.y+.72));}
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(railPoints),new THREE.LineBasicMaterial({color:0x778996,transparent:true,opacity:.82})));
  for(let i=0;i<n;i+=18){const {p,side}=frame(i/n),post=new THREE.Mesh(new THREE.BoxGeometry(.13,.82,.14),railMat);post.position.copy(p).addScaledVector(side,8.9*sign);post.position.y=p.y+.4;scene.add(post);}
 }
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(900,900),grassMat);ground.rotation.x=-Math.PI/2;ground.position.set(0,-.8,-195);ground.receiveShadow=true;scene.add(ground);
}
buildRoad();
function tree(x,z,s){const group=new THREE.Group(),h=4.4*s;const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12*s,.23*s,h,6),barkMat);trunk.position.y=h/2;group.add(trunk);for(let i=0;i<3;i++){const c=new THREE.Mesh(new THREE.ConeGeometry((1.4-i*.18)*s,2.7*s,7),leafMat);c.position.y=h*.55+i*1.08*s;group.add(c);}group.position.set(x,0,z);group.traverse(o=>{if(o.isMesh)o.castShadow=true;});scene.add(group);}

const buildingMats=[0x293449,0x32364c,0x263747,0x3a354c].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.82,metalness:.18}));
const windowCanvas=document.createElement('canvas');windowCanvas.width=128;windowCanvas.height=256;const wctx=windowCanvas.getContext('2d');wctx.fillStyle='#101629';wctx.fillRect(0,0,128,256);for(let y=10;y<250;y+=27)for(let x=8;x<124;x+=25){if(Math.random()>.22){wctx.fillStyle=Math.random()>.55?'#59d9ff':'#e8b96b';wctx.globalAlpha=.45+Math.random()*.5;wctx.fillRect(x,y,13,17);}}wctx.globalAlpha=1;const windowTexture=new THREE.CanvasTexture(windowCanvas);windowTexture.colorSpace=THREE.SRGBColorSpace;const windowMat=new THREE.MeshBasicMaterial({map:windowTexture});
const signMats=[0xff3c9e,0x35dfff,0xc8ff58,0xffa34d].map(c=>new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:2.4,roughness:.35}));
const cityGround=new THREE.Mesh(new THREE.PlaneGeometry(1000,1000),new THREE.MeshStandardMaterial({color:0x101522,roughness:.38,metalness:.22}));cityGround.rotation.x=-Math.PI/2;cityGround.position.set(0,-.72,-190);cityGround.receiveShadow=true;scene.add(cityGround);
// Dense original Japanese mid-rise district. Geometry is instanced for mobile-friendly draw calls.
const cityMetal=material(0x34414d,.42,.72);const facadeGlass=new THREE.MeshStandardMaterial({map:windowTexture,roughness:.18,metalness:.32,emissive:0x344b60,emissiveMap:windowTexture,emissiveIntensity:.55});
const darkGlass=material(0x101c2a,.12,.62),concreteMats=[0x222a35,0x30303a,0x202c36,0x35333b].map(c=>material(c,.72,.28));
const windowGeo=new THREE.PlaneGeometry(.86,1.18),windowInstances=new THREE.InstancedMesh(windowGeo,facadeGlass,2800);
const balconyInstances=new THREE.InstancedMesh(new THREE.BoxGeometry(1.22,.12,.48),material(0x64717a,.42,.72),900);
const pilasterInstances=new THREE.InstancedMesh(new THREE.BoxGeometry(.12,1,.14),material(0x59616b,.62,.42),900);
const acInstances=new THREE.InstancedMesh(new THREE.BoxGeometry(.48,.34,.35),material(0x9ba6ac,.52,.55),600);
const signInstances=new THREE.InstancedMesh(new THREE.BoxGeometry(1.5,.55,.12),signMats[0],120);
const dummy=new THREE.Object3D(),instanceColor=new THREE.Color();let wi=0,bi=0,pi=0,ai=0,si=0;
for(let i=0;i<48;i++){
 const {p,side,tan}=frame((i+.35)/49);
 for(const sign of [-1,1]){
  const width=8+Math.random()*7,depth=9+Math.random()*8,height=13+Math.random()*32,floors=Math.floor(height/2.8),offset=14+Math.random()*16;
  const yaw=Math.atan2(-tan.x,-tan.z)+(sign>0?0:Math.PI),front=-depth/2-.1;
  const building=new THREE.Group();building.position.set(p.x+side.x*offset*sign,0,p.z+side.z*offset*sign);building.rotation.y=yaw;
  const shell=new THREE.Mesh(new THREE.BoxGeometry(width,height,depth),concreteMats[i%concreteMats.length]);shell.position.y=height/2;shell.castShadow=true;shell.receiveShadow=true;building.add(shell);
  const podium=new THREE.Mesh(new THREE.BoxGeometry(width+1,2.8,depth+.8),concreteMats[(i+1)%4]);podium.position.y=1.35;building.add(podium);
  const crown=new THREE.Mesh(new THREE.BoxGeometry(width*.72,1.8,depth*.72),concreteMats[(i+2)%4]);crown.position.set(width*.06,height+.8,0);building.add(crown);
  const roofUnit=new THREE.Mesh(new THREE.BoxGeometry(width*.22,1.8,depth*.28),cityMetal);roofUnit.position.set(-width*.2,height+1.7,depth*.08);building.add(roofUnit);
  const antenna=new THREE.Mesh(new THREE.CylinderGeometry(.035,.06,3.8,5),cityMetal);antenna.position.set(width*.28,height+2.8,0);building.add(antenna);
  scene.add(building);
  const cols=Math.max(3,Math.floor(width/1.65));
  for(let row=0;row<floors;row++)for(let col=0;col<cols;col++){
   const lx=-width/2+.95+col*((width-1.9)/(cols-1)),ly=3.1+row*2.8;
   if(ly>height-1.6||wi>=2800)continue;
   dummy.position.set(building.position.x+Math.cos(yaw)*lx+Math.sin(yaw)*front,ly,building.position.z-Math.sin(yaw)*lx+Math.cos(yaw)*front);
   dummy.rotation.set(0,yaw+Math.PI,0);dummy.scale.set(1,1,1);dummy.updateMatrix();windowInstances.setMatrixAt(wi,dummy.matrix);
   instanceColor.setHSL(.52+Math.random()*.12,.3,.48+Math.random()*.35);windowInstances.setColorAt(wi,instanceColor);wi++;
   if(row>0&&Math.random()>.48&&bi<900){dummy.position.y=ly-.66;dummy.position.z-=Math.cos(yaw)*.18;dummy.position.x-=Math.sin(yaw)*.18;dummy.rotation.set(0,yaw,0);dummy.scale.set(1,1,1);dummy.updateMatrix();balconyInstances.setMatrixAt(bi++,dummy.matrix);}
   if(Math.random()>.72&&ai<600){dummy.position.y=ly-.85;dummy.position.x+=Math.sin(yaw)*.28;dummy.position.z+=Math.cos(yaw)*.28;dummy.rotation.set(0,yaw,0);dummy.updateMatrix();acInstances.setMatrixAt(ai++,dummy.matrix);}
  }
  for(let col=0;col<cols+1;col++){if(pi>=900)break;const lx=-width/2+col*(width/cols);dummy.position.set(building.position.x+Math.cos(yaw)*lx+Math.sin(yaw)*front,Math.min(height*.52,height-2),building.position.z-Math.sin(yaw)*lx+Math.cos(yaw)*front);dummy.rotation.set(0,yaw,0);dummy.scale.set(1,Math.max(2,height*.78),1);dummy.updateMatrix();pilasterInstances.setMatrixAt(pi++,dummy.matrix);}
  if(si<120&&i%2===0){dummy.position.set(building.position.x+Math.sin(yaw)*(front-.3),5.2,building.position.z+Math.cos(yaw)*(front-.3));dummy.rotation.set(0,yaw+Math.PI,0);dummy.scale.set(width*.56,1,1);dummy.updateMatrix();signInstances.setMatrixAt(si++,dummy.matrix);}
 }
}
windowInstances.count=wi;balconyInstances.count=bi;pilasterInstances.count=pi;acInstances.count=ai;signInstances.count=si;
scene.add(windowInstances,balconyInstances,pilasterInstances,acInstances,signInstances);

// Distant layered skyline: varied tower profiles, roof crowns and illuminated vertical cores.
const skylineMats=[0x202d42,0x293750,0x30364d,0x263d4b].map(c=>material(c,.38,.48));
const skylineGlow=[0x36dfff,0xff4f9e,0xe7b96e].map(c=>new THREE.MeshBasicMaterial({color:c}));
for(let i=0;i<42;i++){
 const side=i%2?1:-1,z=-18-(i/2)*18+(Math.random()-.5)*10;
 const x=side*(54+Math.random()*78),w=9+Math.random()*15,d=10+Math.random()*17,h=28+Math.random()*82;
 const tower=new THREE.Group();tower.position.set(x,-.6,z);
 const shell=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),skylineMats[i%skylineMats.length]);shell.position.y=h/2;shell.castShadow=true;tower.add(shell);
 const podium=new THREE.Mesh(new THREE.BoxGeometry(w*1.18,3,d*1.14),skylineMats[(i+1)%skylineMats.length]);podium.position.y=1.5;tower.add(podium);
 const crown=new THREE.Mesh(new THREE.BoxGeometry(w*.72,2.2,d*.72),skylineMats[(i+2)%skylineMats.length]);crown.position.set(w*.08,h+1,0);tower.add(crown);
 const spine=new THREE.Mesh(new THREE.BoxGeometry(.16,h*.72,.12),skylineGlow[i%3]);spine.position.set(-w*.32,h*.52,d/2+.07);tower.add(spine);
 for(let floor=2;floor<h-3;floor+=4.2){
  const strip=new THREE.Mesh(new THREE.BoxGeometry(w*.72,.055,.045),skylineGlow[(i+floor|0)%3]);strip.position.set(0,floor,d/2+.06);tower.add(strip);
 }
 const antenna=new THREE.Mesh(new THREE.CylinderGeometry(.045,.08,4+Math.random()*7,5),cityMetal);antenna.position.set(w*.2,h+4,0);tower.add(antenna);
 scene.add(tower);
}
const poleMat=material(0x394258,.35,.65);
for(let i=0;i<38;i++){const {p,side}=frame(i/39),sign=i%2?1:-1,x=p.x+side.x*8.2*sign,z=p.z+side.z*8.2*sign,pole=new THREE.Mesh(new THREE.CylinderGeometry(.045,.07,5.2,6),poleMat);pole.position.set(x,2.6,z);scene.add(pole);const glow=new THREE.PointLight(i%2?0x36cfff:0xff4da6,5,22,2);glow.position.set(x,4.8,z);scene.add(glow);}
for(let i=0;i<18;i++){const {p,side}=frame(i/19),puddle=new THREE.Mesh(new THREE.CircleGeometry(1.6+Math.random()*2.8,20),new THREE.MeshBasicMaterial({color:i%2?0x15334c:0x321b39,transparent:true,opacity:.28,depthWrite:false}));puddle.rotation.x=-Math.PI/2;puddle.scale.set(1,.35,1);puddle.position.set(p.x+side.x*(Math.random()*5-2.5),p.y+.055,p.z);scene.add(puddle);}



/* Original Minato landmark set: elevated rail, luminous river and a flying
   mechanical guardian. Built from reusable low-cost geometry, not flat UI art. */
const landmarkMetal=material(0x17232d,.32,.78),railGlow=new THREE.MeshStandardMaterial({color:0x40dfff,emissive:0x087ca7,emissiveIntensity:2.1}),waterMat=new THREE.MeshPhysicalMaterial({color:0x102c42,roughness:.12,metalness:.55,clearcoat:1,clearcoatRoughness:.05});
const railGroup=new THREE.Group();
for(let side of [-1,1]){
 const beam=new THREE.Mesh(new THREE.BoxGeometry(1.15,.65,390),landmarkMetal);beam.position.set(side*19,8,-198);railGroup.add(beam);
 const lightStrip=new THREE.Mesh(new THREE.BoxGeometry(.08,.08,390),railGlow);lightStrip.position.set(side*19,7.62,-198);railGroup.add(lightStrip);
 for(let z=-15;z>-390;z-=28){const pillar=new THREE.Mesh(new THREE.BoxGeometry(.48,8,.55),landmarkMetal);pillar.position.set(side*19,3.8,z);railGroup.add(pillar);}
}
const train=new THREE.Group();
for(let i=0;i<3;i++){const coach=new THREE.Mesh(new RoundedBoxGeometry(3.2,2.35,12,4,.28),material(i===1?0x263947:0x1a2936,.25,.72));coach.position.z=-i*12.2;train.add(coach);const stripe=new THREE.Mesh(new THREE.BoxGeometry(3.24,.12,11.8),railGlow);stripe.position.set(0,.22,-i*12.2);train.add(stripe);for(let w=0;w<5;w++){const win=new THREE.Mesh(new THREE.BoxGeometry(.035,.72,1.55),windowMat);win.position.set(1.615,.35,-i*12.2-4.4+w*2.1);train.add(win);}}
train.position.set(19,9,-115);scene.add(railGroup,train);
const canal=new THREE.Mesh(new THREE.PlaneGeometry(15,230),waterMat);canal.rotation.x=-Math.PI/2;canal.position.set(-36,-.45,-210);scene.add(canal);
for(let i=0;i<26;i++){const ripple=new THREE.Mesh(new THREE.PlaneGeometry(1.2,.035),new THREE.MeshBasicMaterial({color:0x49cfff,transparent:true,opacity:.24}));ripple.rotation.x=-Math.PI/2;ripple.position.set(-42+Math.random()*12,-.41,-95-i*8);scene.add(ripple);}
const falls=new THREE.Group();const fallSheet=new THREE.Mesh(new THREE.PlaneGeometry(12,19),new THREE.MeshBasicMaterial({color:0x61d9ff,transparent:true,opacity:.52,side:THREE.DoubleSide}));fallSheet.position.set(-36,9,-310);falls.add(fallSheet);const fallPool=new THREE.Mesh(new THREE.CircleGeometry(8,32),waterMat);fallPool.rotation.x=-Math.PI/2;fallPool.position.set(-36,-.38,-310);falls.add(fallPool);scene.add(falls);
// Flying dragon silhouette with articulated tail, broad membrane wings and cyan eyes.
const dragon=new THREE.Group(),dragonBody=material(0x111b28,.28,.82),wingMat=new THREE.MeshStandardMaterial({color:0x1b3545,roughness:.38,metalness:.62,side:THREE.DoubleSide});
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.8,9,6,12),dragonBody);torso.rotation.z=Math.PI/2;dragon.add(torso);
for(let side of [-1,1]){
 const wingShape=new THREE.Shape();wingShape.moveTo(0,0);wingShape.quadraticCurveTo(3,1.2,9,5);wingShape.lineTo(7,1);wingShape.lineTo(10,-2);wingShape.lineTo(4,-1.1);wingShape.lineTo(1,-2);wingShape.closePath();
 const wing=new THREE.Mesh(new THREE.ShapeGeometry(wingShape,8),wingMat);wing.position.set(0,.35,0);wing.scale.set(side,1,1);dragon.add(wing);
 const spar=new THREE.Mesh(new THREE.CylinderGeometry(.09,.16,9,8),landmarkMetal);spar.rotation.z=-side*.58;spar.position.set(side*4,.5,0);dragon.add(spar);
 const eye=new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),railGlow);eye.position.set(side*.68,.22,-5.1);dragon.add(eye);
}
for(let i=0;i<7;i++){const seg=new THREE.Mesh(new THREE.ConeGeometry(.52-i*.045,2.25,8),dragonBody);seg.rotation.z=Math.PI/2;seg.position.set(5+i*1.55,-.1,0);dragon.add(seg);}
dragon.position.set(0,31,-165);dragon.rotation.y=-.28;dragon.scale.setScalar(1.7);scene.add(dragon);
// Camera-local rain particles follow the car; no fake screen-space scanlines.
const rainCount=560,rainPositions=new Float32Array(rainCount*6),rainGeo=new THREE.BufferGeometry();
for(let i=0;i<rainCount;i++){const k=i*6,x=(Math.random()-.5)*48,y=-7+Math.random()*24,z=-4-Math.random()*48,streak=.48+Math.random()*.42;rainPositions[k]=x;rainPositions[k+1]=y;rainPositions[k+2]=z;rainPositions[k+3]=x-.10;rainPositions[k+4]=y-streak;rainPositions[k+5]=z+.04;}
rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));
const rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0xc7eaff,transparent:true,opacity:.34,depthWrite:false}));
camera.add(rain);
// Fine low mist gives the wet road and distant lamps a little atmospheric depth.
const mistCount=260,mistPositions=new Float32Array(mistCount*3);
for(let i=0;i<mistCount;i++){mistPositions[i*3]=(Math.random()-.5)*100;mistPositions[i*3+1]=.12+Math.random()*1.7;mistPositions[i*3+2]=-Math.random()*420;}
const mistGeo=new THREE.BufferGeometry();mistGeo.setAttribute('position',new THREE.BufferAttribute(mistPositions,3));
const roadMist=new THREE.Points(mistGeo,new THREE.PointsMaterial({color:0xa9c8dc,size:.16,transparent:true,opacity:.12,depthWrite:false}));
scene.add(roadMist);

function makeCar(paint=0x9d2026){
 const car=new THREE.Group(),body=material(paint,.2,.68),carbon=material(0x090d13,.32,.45),glass=new THREE.MeshPhysicalMaterial({color:0x102536,roughness:.08,metalness:.35,clearcoat:1,transparent:true,opacity:.88}),rubber=material(0x080a0d,.94),rim=material(0xaebdc8,.2,.9),chrome=material(0x71818d,.22,.85),lamp=new THREE.MeshStandardMaterial({color:0xeaf7ff,emissive:0xb7e8ff,emissiveIntensity:3});
 const add=(geo,mat,x,y,z,rz=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.z=rz;m.castShadow=true;m.receiveShadow=true;car.add(m);return m;};
 // Sculpted lower shell and separate upper fenders give the car a planted GT silhouette.
 add(new RoundedBoxGeometry(2.02,.48,4.25,5,.16),body,0,.69,0);
 add(new RoundedBoxGeometry(1.92,.17,1.18,4,.08),body,0,.96,-1.47);
 add(new RoundedBoxGeometry(1.9,.16,1.05,4,.08),body,0,.96,1.48);
 add(new RoundedBoxGeometry(1.84,.11,3.25,4,.045),carbon,0,.48,0);
 // Sloped fastback cabin.
 const cabinShape=new THREE.Shape();cabinShape.moveTo(-.77,1.02);cabinShape.lineTo(.77,1.02);cabinShape.lineTo(.62,1.58);cabinShape.quadraticCurveTo(.58,1.69,.42,1.72);cabinShape.lineTo(-.43,1.72);cabinShape.quadraticCurveTo(-.61,1.68,-.67,1.53);cabinShape.closePath();
 const cabinGeo=new THREE.ExtrudeGeometry(cabinShape,{depth:1.82,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.045,bevelThickness:.045,curveSegments:8});
 const cabinMesh=add(cabinGeo,body,0,0,-.88);cabinMesh.material=body;
 add(new RoundedBoxGeometry(1.43,.045,1.5,3,.025),glass,0,1.57,-.02);
 // Individually modeled front and rear glass, with rake matching a fastback coupe.
 const windMat=new THREE.MeshPhysicalMaterial({color:0x071722,roughness:.075,metalness:.28,clearcoat:1,transparent:true,opacity:.94,side:THREE.DoubleSide});
 const pane=(a,b,c,d)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c,...d],3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();return add(g,windMat,0,0,0);};
 pane([-.69,1.13,-.72],[.69,1.13,-.72],[.55,1.62,-.28],[-.55,1.62,-.28]);
 pane([-.55,1.62,.72],[.55,1.62,.72],[.69,1.12,1.0],[-.69,1.12,1.0]);
 // Subtle roof panel, window seals and body-coloured pillars.
 add(new RoundedBoxGeometry(1.12,.035,.92,4,.018),carbon,0,1.735,.12);
 for(const side of [-1,1]){
  const pillar=add(new RoundedBoxGeometry(.055,.58,.075,3,.02),carbon,side*.68,1.38,-.43);
  pillar.rotation.x=-.18;
  const rearPillar=add(new RoundedBoxGeometry(.06,.54,.08,3,.02),body,side*.66,1.37,.52);
  rearPillar.rotation.x=.24;
  // Door shut lines and lower sculpted side skirts.
  add(new RoundedBoxGeometry(.018,.38,1.12,2,.008),carbon,side*.985,.78,.04);
  add(new RoundedBoxGeometry(.13,.18,2.55,3,.045),body,side*.96,.49,.02);
  for(let slat=0;slat<4;slat++)add(new RoundedBoxGeometry(.035,.035,.42,2,.01),chrome,side*1.015,.72,-.18+slat*.12);
 }
 // Front and rear wheel-arch lips follow the tire radius.
 for(const side of [-1,1])for(const z of [-1.38,1.38]){
  const arch=new THREE.Mesh(new THREE.TorusGeometry(.51,.075,8,28,Math.PI),body);
  arch.rotation.set(0,Math.PI/2,0);arch.position.set(side*1.015,.48,z);arch.castShadow=true;car.add(arch);
 }
 // Rear glass deck, exhaust tips and diffuser fins.
 add(new RoundedBoxGeometry(1.48,.08,.68,4,.035),body,0,1.02,1.22);
 for(const x of [-.68,.68]){
  const tip=new THREE.Mesh(new THREE.CylinderGeometry(.105,.12,.22,16),chrome);tip.rotation.z=Math.PI/2;tip.position.set(x,.51,2.12);car.add(tip);
 }
 for(let fin=-2;fin<=2;fin++)add(new RoundedBoxGeometry(.055,.18,.3,2,.02),chrome,fin*.28,.43,2.02);
 // Glass side panels and windshield / rear glass as glossy sloped inserts.
 for(const side of [-1,1]){
  const sideGlass=add(new THREE.BufferGeometry(),glass,side*.775,1.37,.02);
  const verts=new Float32Array([side*.0,0,-.72, side*.0,.43,-.48, side*.0,.43,.55, side*.0,0,.72]);
  sideGlass.geometry.setAttribute('position',new THREE.BufferAttribute(verts,3));sideGlass.geometry.setIndex([0,1,2,0,2,3]);sideGlass.geometry.computeVertexNormals();sideGlass.position.x=side*.775;sideGlass.position.y=1.08;
  add(new RoundedBoxGeometry(.08,.08,.2,3,.025),chrome,side*.84,1.22,-.88);
  add(new RoundedBoxGeometry(.12,.13,.22,3,.035),body,side*.94,1.03,-.9);
  add(new RoundedBoxGeometry(.1,.13,.42,3,.03),carbon,side*.96,.55,0);
 }
 // Front splitter, rear diffuser, grille and aerodynamic deck.
 add(new RoundedBoxGeometry(1.95,.13,.26,4,.045),carbon,0,.48,-2.05);
 add(new RoundedBoxGeometry(1.82,.13,.28,4,.04),carbon,0,.48,2.04);
 add(new RoundedBoxGeometry(1.12,.19,.035,3,.02),carbon,0,.67,-2.145);
 add(new RoundedBoxGeometry(1.48,.08,.1,3,.025),chrome,0,.59,-2.17);
 add(new RoundedBoxGeometry(1.8,.09,.16,4,.035),body,0,1.15,1.91);
 for(const x of [-.68,.68]){
  add(new RoundedBoxGeometry(.5,.14,.07,3,.035),lamp,x,.89,-2.13);
  add(new RoundedBoxGeometry(.48,.13,.07,3,.03),new THREE.MeshStandardMaterial({color:0xff263e,emissive:0xc40022,emissiveIntensity:2}),x,.86,2.13);
  // Wheel arch lips and side mirrors.
  add(new RoundedBoxGeometry(.12,.16,1.15,3,.06),body,x*1.39,.69,0);
 }
 // Raised rear wing on two supports.
 for(const x of [-.58,.58])add(new RoundedBoxGeometry(.07,.42,.08,2,.02),carbon,x,1.43,1.72);
 add(new RoundedBoxGeometry(2.0,.09,.34,4,.04),carbon,0,1.65,1.72);
 const wheels=[];
 for(const x of [-1,1])for(const z of [-1.38,1.38]){
  const pivot=new THREE.Group();pivot.position.set(x*1.02,.48,z);
  const tire=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.31,32),rubber);tire.rotation.z=Math.PI/2;pivot.add(tire);
  const rimOuter=new THREE.Mesh(new THREE.CylinderGeometry(.29,.29,.325,24),rim);rimOuter.rotation.z=Math.PI/2;pivot.add(rimOuter);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.105,.105,.34,16),carbon);hub.rotation.z=Math.PI/2;pivot.add(hub);
  for(let j=0;j<10;j++){const spoke=new THREE.Mesh(new THREE.BoxGeometry(.035,.035,.28),chrome);spoke.position.set(0,Math.cos(j*Math.PI/5)*.17,Math.sin(j*Math.PI/5)*.17);spoke.rotation.x=j*Math.PI/5;pivot.add(spoke);}
  const brake=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.025,24),material(0x59636b,.45,.6));brake.rotation.z=Math.PI/2;brake.position.x=x*.17;pivot.add(brake);
  const caliper=new THREE.Mesh(new THREE.BoxGeometry(.12,.22,.1),material(0xb52c36,.4,.35));caliper.position.set(x*.19,.14,.16);pivot.add(caliper);
  const hubRing=new THREE.Mesh(new THREE.TorusGeometry(.235,.018,6,24),chrome);hubRing.rotation.y=Math.PI/2;hubRing.position.x=x*.18;pivot.add(hubRing);
  car.add(pivot);wheels.push({pivot,z,restY:.48,phase:Math.random()*6});
 }
 // Separate projector lenses and LED signatures make the front fascia read at night.
 for(const x of [-.68,.68]){
  const projector=new THREE.Mesh(new THREE.SphereGeometry(.095,16,12),new THREE.MeshBasicMaterial({color:0xf4fbff}));
  projector.position.set(x,.9,-2.17);car.add(projector);
  const led=new THREE.Mesh(new THREE.BoxGeometry(.42,.025,.035),new THREE.MeshBasicMaterial({color:0x9feaff}));
  led.position.set(x,.79,-2.17);car.add(led);
  const tailbar=new THREE.Mesh(new THREE.BoxGeometry(.58,.035,.045),new THREE.MeshBasicMaterial({color:0xff1838}));
  tailbar.position.set(x,.94,2.17);car.add(tailbar);
 }
 for(const x of [-.68,.68]){
  const beam=new THREE.SpotLight(0xe8f4ff,36,58,.32,.55,1.25);beam.position.set(x,.83,-2.05);beam.target.position.set(x,.1,-28);car.add(beam,beam.target);
 }
 car.userData.wheels=wheels;car.userData.body=car;return car;
}


function makeTrafficCar(kind,paint){
 const root=new THREE.Group(),paintMat=new THREE.MeshPhysicalMaterial({color:paint,roughness:.27,metalness:.52,clearcoat:.85,clearcoatRoughness:.16}),trim=material(0x101820,.42,.48),glass=new THREE.MeshPhysicalMaterial({color:0x0b1c29,roughness:.1,metalness:.32,clearcoat:1}),rubber=material(0x070a0d,.94),alloy=material(0xaeb9bf,.22,.9);
 const dims=[
  {w:1.82,h:.55,l:4.05,roofW:1.48,roofH:.62,roofL:1.82,roofZ:.08,wh:.39,wheelZ:1.27},
  {w:1.88,h:.62,l:4.25,roofW:1.56,roofH:.73,roofL:2.25,roofZ:.22,wh:.43,wheelZ:1.35},
  {w:1.92,h:.68,l:4.45,roofW:1.58,roofH:.82,roofL:2.05,roofZ:.12,wh:.45,wheelZ:1.4},
  {w:1.78,h:.52,l:3.82,roofW:1.46,roofH:.58,roofL:1.62,roofZ:.04,wh:.37,wheelZ:1.2},
  {w:2.02,h:.72,l:4.7,roofW:1.72,roofH:.9,roofL:2.35,roofZ:.28,wh:.46,wheelZ:1.48}
 ][kind%5];
 const add=(geo,mat,x,y,z,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;root.add(m);return m;};
 add(new RoundedBoxGeometry(dims.w,dims.h,dims.l,6,.16),paintMat,0,.65,0);
 add(new RoundedBoxGeometry(dims.roofW,dims.roofH,dims.roofL,6,.17),paintMat,0,1.17,dims.roofZ);
 // Separate dark glazing, pillars and sloped windscreen planes give each silhouette depth.
 for(const side of [-1,1]){
  add(new RoundedBoxGeometry(.035,.43,dims.roofL*.72,3,.018),glass,side*dims.roofW*.505,1.22,dims.roofZ);
  add(new RoundedBoxGeometry(.075,.55,.09,3,.02),trim,side*dims.roofW*.47,1.22,dims.roofZ-dims.roofL*.34,0,0,-side*.08);
  add(new RoundedBoxGeometry(.075,.55,.09,3,.02),trim,side*dims.roofW*.47,1.22,dims.roofZ+dims.roofL*.34,0,0,side*.08);
  add(new RoundedBoxGeometry(.09,.07,.28,3,.025),trim,side*dims.w*.49,1.02,-.78);
  add(new RoundedBoxGeometry(.12,.13,.18,3,.035),paintMat,side*dims.w*.54,1.02,-.82);
  add(new RoundedBoxGeometry(.12,.16,dims.l*.65,3,.035),trim,side*(dims.w*.49),.48,0);
  // Door handles and side protection strip.
  add(new RoundedBoxGeometry(.16,.035,.045,2,.012),alloy,side*dims.w*.505,.76,.18);
 }
 const wind=new THREE.Mesh(new THREE.PlaneGeometry(dims.roofW*.88,.52),glass);wind.position.set(0,1.43,-dims.l*.34);wind.rotation.x=-.38;wind.castShadow=false;root.add(wind);
 const rearGlass=new THREE.Mesh(new THREE.PlaneGeometry(dims.roofW*.86,.46),glass);rearGlass.position.set(0,1.43,dims.l*.34);rearGlass.rotation.x=Math.PI+.38;root.add(rearGlass);
 // Front fascia: recessed grille, lower intake, projector lamps and fog-light pockets.
 add(new RoundedBoxGeometry(dims.w*.42,.2,.075,3,.025),trim,0,.58,-dims.l*.505);
 add(new RoundedBoxGeometry(dims.w*.66,.13,.08,3,.025),trim,0,.43,-dims.l*.5);
 add(new RoundedBoxGeometry(dims.w*.32,.12,.025,2,.008),material(0x35434d,.65,.5),0,.57,-dims.l*.55);
 for(let n=0;n<7;n++)add(new RoundedBoxGeometry(.025,.09,.018,1,.004),alloy,-dims.w*.14+n*dims.w*.28/6,.57,-dims.l*.566);
 const headMat=new THREE.MeshBasicMaterial({color:0xe8f8ff});
 const tailMat=new THREE.MeshBasicMaterial({color:0xff1738});
 for(const side of [-1,1]){
  add(new RoundedBoxGeometry(.4,.105,.055,3,.022),headMat,side*dims.w*.34,.79,-dims.l*.515);
  add(new RoundedBoxGeometry(.28,.055,.04,3,.018),new THREE.MeshBasicMaterial({color:0x9bdfff}),side*dims.w*.34,.69,-dims.l*.52);
  add(new RoundedBoxGeometry(.48,.12,.06,3,.02),tailMat,side*dims.w*.32,.79,dims.l*.505);
  add(new RoundedBoxGeometry(.19,.09,.035,2,.015),trim,side*dims.w*.34,.53,dims.l*.51);
 }
 add(new RoundedBoxGeometry(dims.w*.58,.07,.08,3,.02),trim,0,.39,dims.l*.505);
 // Wheels with open multi-spoke alloys, brake discs and visible tread shoulders.
 const wheels=[];
 for(const side of [-1,1])for(const z of [-dims.wheelZ,dims.wheelZ]){
  const wheel=new THREE.Group();wheel.position.set(side*(dims.w*.51),dims.wh,z);root.add(wheel);wheels.push(wheel);
  const tire=new THREE.Mesh(new THREE.CylinderGeometry(dims.wh,dims.wh,.24,28),rubber);tire.rotation.z=Math.PI/2;wheel.add(tire);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(dims.wh*.66,dims.wh*.66,.255,24),alloy);rim.rotation.z=Math.PI/2;wheel.add(rim);
  const disc=new THREE.Mesh(new THREE.CylinderGeometry(dims.wh*.48,dims.wh*.48,.018,24),material(0x58636a,.36,.8));disc.rotation.z=Math.PI/2;disc.position.x=side*.13;wheel.add(disc);
  for(let k=0;k<5;k++){const a=k*Math.PI*2/5,spoke=new THREE.Mesh(new THREE.BoxGeometry(.045,.045,dims.wh*.9),alloy);spoke.position.set(side*.14,Math.cos(a)*dims.wh*.28,Math.sin(a)*dims.wh*.28);spoke.rotation.x=a;wheel.add(spoke);}
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.27,14),trim);hub.rotation.z=Math.PI/2;wheel.add(hub);
 }
 // Mirrors, roof details, rear exhausts and a reflective registration plate.
 for(const side of [-1,1])add(new RoundedBoxGeometry(.18,.1,.25,3,.04),paintMat,side*(dims.w*.56),1.12,-dims.l*.27,0,0,side*.12);
 add(new RoundedBoxGeometry(dims.w*.38,.13,.035,3,.01),material(0xc5d0d5,.28,.5),0,.56,-dims.l*.555);
 add(new RoundedBoxGeometry(dims.w*.38,.11,.035,3,.01),material(0xc5d0d5,.28,.5),0,.56,dims.l*.555);
 root.userData.wheels=wheels;root.userData.body=root;return root;
}

function makeGallardo(paint=0xd84b18){
 const g=new THREE.Group(),paintMat=new THREE.MeshPhysicalMaterial({color:paint,roughness:.23,metalness:.62,clearcoat:1,clearcoatRoughness:.12}),carbon=material(0x080d12,.32,.55),glass=new THREE.MeshPhysicalMaterial({color:0x07131d,roughness:.08,metalness:.35,clearcoat:1,transparent:true,opacity:.96}),rubber=material(0x08090b,.92),alloy=material(0xb8c3c9,.2,.92),dark=material(0x171d23,.4,.55);
 const add=(geo,mat,x,y,z,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;};
 // Low, wide Gallardo-style wedge: front is -Z, rear is +Z.
 add(new RoundedBoxGeometry(2.02,.43,4.35,5,.13),paintMat,0,.66,0);
 add(new RoundedBoxGeometry(1.94,.18,1.22,4,.06),paintMat,0,.87,-1.48);
 add(new RoundedBoxGeometry(1.98,.19,1.05,4,.06),paintMat,0,.88,1.48);
 // Angular hood and rear deck panels.
 const top=(pts,y,mat)=>{const sh=new THREE.Shape();sh.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)sh.lineTo(pts[i][0],pts[i][1]);sh.closePath();const m=new THREE.Mesh(new THREE.ShapeGeometry(sh),mat);m.rotation.x=-Math.PI/2;m.position.y=y;m.castShadow=true;g.add(m);return m;};
 top([[-.88,-2.02],[.88,-2.02],[.91,-.92],[.68,-.58],[-.68,-.58],[-.91,-.92]],.91,paintMat);
 top([[-.9,.78],[.9,.78],[.84,1.92],[-.84,1.92]],.91,paintMat);
 // Low cab, sharply raked windscreen and rear glass.
 const cabShape=new THREE.Shape();cabShape.moveTo(-.69,1.02);cabShape.lineTo(.69,1.02);cabShape.lineTo(.56,1.51);cabShape.lineTo(.38,1.59);cabShape.lineTo(-.38,1.59);cabShape.lineTo(-.56,1.51);cabShape.closePath();
 const cab=add(new THREE.ExtrudeGeometry(cabShape,{depth:1.42,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.035,bevelThickness:.035}),paintMat,0,0,-.68);
 add(new RoundedBoxGeometry(1.12,.035,1.02,3,.015),glass,0,1.56,.02);
 const pane=(a,b,c,d)=>{const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c,...d],3));geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();add(geo,glass,0,0,0);};
 pane([-.62,1.08,-.69],[.62,1.08,-.69],[.49,1.51,-.31],[-.49,1.51,-.31]);
 pane([-.49,1.51,.75],[.49,1.51,.75],[.63,1.06,.9],[-.63,1.06,.9]);
 for(const side of [-1,1]){
  add(new RoundedBoxGeometry(.055,.52,.06,2,.018),carbon,side*.64,1.3,-.42,0,0,-side*.12);
  add(new RoundedBoxGeometry(.05,.45,.07,2,.018),paintMat,side*.62,1.29,.57,0,0,side*.18);
  // Door blade, deep side intake and sharp lower sill.
  add(new RoundedBoxGeometry(.018,.34,1.05,2,.008),dark,side*1.008,.73,.15);
  add(new RoundedBoxGeometry(.15,.27,.58,3,.035),carbon,side*.985,.68,.94,0,0,side*.12);
  add(new RoundedBoxGeometry(.12,.13,2.42,3,.04),paintMat,side*.97,.46,.02);
  add(new RoundedBoxGeometry(.17,.1,.32,3,.03),paintMat,side*1.03,1.05,-.82,0,0,side*.08);
  // Side mirror on a short stalk.
  add(new RoundedBoxGeometry(.11,.075,.28,3,.035),carbon,side*.84,1.32,-.66,0,0,side*.12);
  add(new RoundedBoxGeometry(.2,.12,.34,4,.055),paintMat,side*.94,1.37,-.66,0,0,side*.12);
 }
 // Signature angular front lamps, lower intakes and rear honeycomb grille.
 for(const side of [-1,1]){
  add(new RoundedBoxGeometry(.55,.075,.2,3,.025),glass,side*.61,.82,-2.08,0,0,side*.16);
  add(new RoundedBoxGeometry(.43,.025,.035,2,.01),new THREE.MeshBasicMaterial({color:0xc8f5ff}),side*.62,.86,-2.19);
  add(new RoundedBoxGeometry(.68,.16,.13,3,.025),carbon,side*.56,.55,-2.13);
  add(new RoundedBoxGeometry(.62,.07,.12,3,.02),new THREE.MeshBasicMaterial({color:0xff263e,emissive:0x9b001c}),side*.58,.82,2.13);
 }
 add(new RoundedBoxGeometry(1.45,.18,.12,3,.025),carbon,0,.58,-2.13);
 add(new RoundedBoxGeometry(1.55,.28,.09,3,.025),carbon,0,.57,2.13);
 for(let i=0;i<11;i++)add(new RoundedBoxGeometry(.045,.2,.025,1,.005),dark,-.68+i*.136,.58,2.19);
 // Flat undertray, front splitter, rear diffuser and twin exhausts.
 add(new RoundedBoxGeometry(1.82,.11,3.15,3,.035),carbon,0,.43,0);
 add(new RoundedBoxGeometry(2.12,.09,.28,3,.025),carbon,0,.43,-2.12);
 add(new RoundedBoxGeometry(1.86,.12,.32,3,.025),carbon,0,.43,2.08);
 for(const x of [-.58,.58]){const ex=add(new THREE.CylinderGeometry(.105,.12,.2,18),alloy,x,.55,2.17,Math.PI/2);ex.rotation.z=Math.PI/2;}
 // Five-spoke wheels with visible brake discs and red calipers.
 const wheels=[];
 for(const x of [-1,1])for(const z of [-1.38,1.38]){
  const pivot=new THREE.Group();pivot.position.set(x*1.02,.47,z);g.add(pivot);
  const tire=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.3,40),rubber);tire.rotation.z=Math.PI/2;pivot.add(tire);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(.305,.305,.315,32),alloy);rim.rotation.z=Math.PI/2;pivot.add(rim);
  const disc=new THREE.Mesh(new THREE.CylinderGeometry(.235,.235,.025,32),dark);disc.rotation.z=Math.PI/2;disc.position.x=x*.17;pivot.add(disc);
  for(let k=0;k<5;k++){const a=k*Math.PI*2/5,spoke=new THREE.Mesh(new THREE.BoxGeometry(.045,.045,.28),alloy);spoke.position.set(0,Math.cos(a)*.16,Math.sin(a)*.16);spoke.rotation.x=a;pivot.add(spoke);}
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.33,16),carbon);hub.rotation.z=Math.PI/2;pivot.add(hub);
  const caliper=new THREE.Mesh(new THREE.BoxGeometry(.12,.22,.09),material(0xb32632,.4,.35));caliper.position.set(x*.19,.13,.15);pivot.add(caliper);
  g.userData.wheels??=[];g.userData.wheels.push({pivot,z,restY:.47,phase:Math.random()*6});wheels.push(pivot);
 }
 // Wheel arch eyebrows, front fender creases and rear haunches.
 for(const side of [-1,1])for(const z of [-1.38,1.38]){const arch=new THREE.Mesh(new THREE.TorusGeometry(.49,.055,8,36,Math.PI),paintMat);arch.rotation.set(0,Math.PI/2,0);arch.position.set(side*1.015,.47,z);g.add(arch);}
 // Rear engine-cover louvers and glass panel.
 add(new RoundedBoxGeometry(1.05,.035,.62,3,.015),glass,0,1.02,1.36);
 for(let i=0;i<7;i++)add(new RoundedBoxGeometry(1.18,.025,.045,2,.01),carbon,0,1.045,1.12+i*.075);
 // Gallardo-style roof antenna and badges (generic, no copied logo).
 add(new RoundedBoxGeometry(.035,.025,.32,2,.01),carbon,0,1.61,.36,0,0,.16);
 const badgeMat=new THREE.MeshStandardMaterial({color:0xd8d8d2,metalness:.8,roughness:.25});
 add(new THREE.CircleGeometry(.055,16),badgeMat,0,.9,-1.94,-Math.PI/2);
 // Functional dual projector headlights: the spotlights illuminate the road and nearby scenery.
 for(const x of [-.68,.68]){
  const projector=new THREE.Mesh(new THREE.CircleGeometry(.105,20),new THREE.MeshBasicMaterial({color:0xeaf8ff}));
  projector.position.set(x,.82,-2.18);projector.rotation.y=x<0?-.12:.12;g.add(projector);
  const lamp=new THREE.SpotLight(0xe7f5ff,78,82,.31,.72,1.35);
  lamp.position.set(x,.82,-2.08);
  const aim=new THREE.Object3D();aim.position.set(x,.12,-34);g.add(aim);lamp.target=aim;g.add(lamp);
 }
 g.userData.body=g;return g;
}
const legacyWorldObjects=[...scene.children];
const car=makeGallardo(0xd94b18);scene.add(car);

const traffic=[];
for(let i=0;i<5;i++){const rival=i===4,vehicle=makeTrafficCar(i,[0xd9e0e8,0x202a38,0xe2a42d,0x4c9caa,0x5b63e8][i]);vehicle.scale.setScalar(rival?1.02:.96);scene.add(vehicle);traffic.push({car:vehicle,t:.09+i*.155,lane:(i%2?2.5:-2.5),speed:rival?24:12+i*1.7,rival});}

// Race gates: visible, ordered checkpoints along the circuit.
const raceCheckpoints=[.13,.28,.43,.58,.73,.88];
const checkpointObjects=[];
raceCheckpoints.forEach((t,i)=>{
 const {p,side}=frame(t),gate=new THREE.Group();
 for(const sign of [-1,1]){const post=new THREE.Mesh(new THREE.BoxGeometry(.24,3.8,.24),new THREE.MeshStandardMaterial({color:0x42dfff,emissive:0x159ac0,emissiveIntensity:1.7}));post.position.set(side.x*6.25*sign,1.9,side.z*6.25*sign);gate.add(post);}
 const beam=new THREE.Mesh(new THREE.BoxGeometry(12.5,.2,.22),new THREE.MeshStandardMaterial({color:0x42dfff,emissive:0x159ac0,emissiveIntensity:1.8}));beam.position.y=3.8;gate.add(beam);
 gate.position.copy(p);gate.rotation.y=Math.atan2(-frame(t).tan.x,-frame(t).tan.z);scene.add(gate);checkpointObjects.push(gate);
});
const state={pos:track.getPointAt(.012),yaw:0,speed:0,velocity:new THREE.Vector3(),score:0,mode:'free',started:false,paused:true,elapsed:0,camera:0,drifting:false,slip:0,bodyBounce:0,bodyPitch:0,raceCountdown:3,checkpoint:0,raceFinished:false,studio:false,studioYaw:0,studioPitch:.28,studioDistance:10,studioFov:48,studioExposure:1.15,studioDragging:false,lastPointerX:0,lastPointerY:0};
car.position.copy(state.pos);
let mapReady=false;
let plateauTiles=null;
let tokyoRoadSegments=[];
const roadCellSize=120;
let roadSegmentGrid=new Map();
function indexRoadSegments(segments){
 roadSegmentGrid=new Map();
 for(const seg of segments){const cx=Math.floor((seg.a.x+seg.b.x)*.5/roadCellSize),cz=Math.floor((seg.a.z+seg.b.z)*.5/roadCellSize),key=cx+','+cz;let bucket=roadSegmentGrid.get(key);if(!bucket){bucket=[];roadSegmentGrid.set(key,bucket);}bucket.push(seg);}
}
const startButton=document.querySelector('#startBtn');
startButton.disabled=true;
startButton.innerHTML='LOADING REAL TOKYO MAP <span>…</span>';
loadTokyoMap(THREE,scene).then(map=>{
  legacyWorldObjects.forEach(object=>{if(object!==hemiLight&&object!==ambientLight&&object!==moon)object.visible=false;});
  checkpointObjects.forEach(object=>object.visible=false);
  track=new THREE.CatmullRomCurve3(map.routePoints,false,'centripetal',.5);
  length=track.getLength();
  tokyoRoadSegments=map.roadSegments;
  indexRoadSegments(tokyoRoadSegments);
  state.pos=track.getPointAt(.012);
  const initialFrame=frame(.012);
  state.yaw=Math.atan2(-initialFrame.tan.x,-initialFrame.tan.z);
  car.position.copy(state.pos);car.rotation.y=state.yaw;
  traffic.forEach((vehicle,i)=>{vehicle.t=.06+i*.07;});
  mapReady=true;qaAgent.event('tokyo_map_loaded',{roads:map.roadCount,buildings:map.buildingCount});startButton.disabled=false;startButton.innerHTML='START ENGINE <span>→</span>';
  try{plateauTiles=addPlateauCity(THREE,camera,renderer,scene,()=>toast('OFFICIAL PLATEAU TOKYO 3D CITY LOADED'));toast('STREAMING OFFICIAL TOKYO 3D CITY DATA');}catch(error){console.warn('PLATEAU CITY INITIALIZATION FAILED',error);}
  document.querySelector('#modeLabel').textContent='TOKYO / MINATO';
  toast('TOKYO MAP READY · '+map.roadCount+' ROADS · '+map.buildingCount+' BUILDINGS');
}).catch(error=>{
  qaAgent.error('tokyo_map_load_failed',error);console.error('TOKYO MAP LOAD FAILED',error);
  startButton.disabled=false;startButton.innerHTML='START ENGINE <span>→</span>';
  const box=document.querySelector('#runtimeError')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'runtimeError'}));
  box.textContent='TOKYO MAP DATA FAILED: '+(error?.message||String(error))+' — retry by refreshing.';
  box.style.cssText='position:fixed;z-index:99;left:12px;right:12px;bottom:12px;padding:14px;background:#4a1018;color:white;font:12px monospace;border:1px solid #ff6878';
});
const keys={},touch={left:false,right:false,gas:false,brake:false,handbrake:false};
addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='Escape')pauseToggle();if(e.code==='KeyM')toggleSound();if(e.code==='KeyH'&&state.started&&!state.studio)playHorn();if(e.code==='KeyC'&&!state.studio)state.camera=(state.camera+1)%3;if(e.code==='KeyP'||e.code==='KeyI')state.studio?exitStudio():enterStudio();if(state.studio){if(e.code==='KeyB')toggleStudioLens();if(e.code==='KeyR')resetStudio();if(e.code==='Equal'||e.code==='NumpadAdd')changeExposure(.1);if(e.code==='Minus'||e.code==='NumpadSubtract')changeExposure(-.1);if(e.code==='KeyH')studioPanel.classList.toggle('minimal');}});
addEventListener('keyup',e=>keys[e.code]=false);
document.querySelectorAll('[data-control]').forEach(b=>{const k=b.dataset.control;const on=e=>{e.preventDefault();touch[k]=true;},off=e=>{e.preventDefault();touch[k]=false;};b.addEventListener('pointerdown',on);['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,off));});
let chosen='free';document.querySelectorAll('.mode').forEach(b=>b.addEventListener('click',()=>{chosen=b.dataset.mode;document.querySelectorAll('.mode').forEach(x=>x.classList.toggle('active',x===b));}));
const intro=document.querySelector('#intro'),hud=document.querySelector('#hud'),pause=document.querySelector('#pause'),studioPanel=document.querySelector('#studio');
function toast(msg){const t=document.querySelector('#toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),1500);}
function start(){if(!mapReady){toast('WAIT FOR TOKYO MAP TO LOAD');return;}startAudio();qaAgent.event('game_started',{mode:chosen});state.mode=chosen;state.started=true;state.paused=false;state.elapsed=0;state.score=0;state.speed=0;state.velocity.set(0,0,0);state.slip=0;state.drifting=false;state.checkpoint=0;state.raceFinished=false;state.raceCountdown=state.mode==='race'?3:0;document.querySelector('#raceStatus').textContent=state.mode==='race'?'3':'';state.pos=track.getPointAt(.012);const startFrame=frame(.012);state.yaw=Math.atan2(-startFrame.tan.x,-startFrame.tan.z);car.position.copy(state.pos);car.rotation.set(0,state.yaw,0);intro.classList.add('hidden');pause.classList.add('hidden');hud.classList.remove('hidden');document.querySelector('#modeLabel').textContent=({free:'FREE DRIVE',drift:'DRIFT CHALLENGE',race:'STREET RACE'})[state.mode];toast('SESSION STARTED');}
function pauseToggle(){if(!state.started||state.studio)return;state.paused=!state.paused;pause.classList.toggle('hidden',!state.paused);}
function enterStudio(){if(!state.started)start();state.studio=true;state.paused=true;pause.classList.add('hidden');hud.classList.add('hidden');studioPanel.classList.remove('hidden');state.studioYaw=0;state.studioPitch=.28;state.studioDistance=10;state.studioFov=48;renderer.toneMappingExposure=state.studioExposure;toast('PHOTO STUDIO / READY');}
function exitStudio(){state.studio=false;state.paused=false;studioPanel.classList.add('hidden');hud.classList.remove('hidden');}
function resetStudio(){state.studioYaw=0;state.studioPitch=.28;state.studioDistance=10;state.studioFov=48;camera.fov=48;camera.updateProjectionMatrix();}
function toggleStudioLens(){state.studioFov=state.studioFov===48?28:48;camera.fov=state.studioFov;camera.updateProjectionMatrix();}
function changeExposure(amount){state.studioExposure=THREE.MathUtils.clamp(state.studioExposure+amount,.6,2.2);renderer.toneMappingExposure=state.studioExposure;document.querySelector('#exposureValue').textContent=state.studioExposure.toFixed(2);}
function saveStudioShot(){composer.render();const a=document.createElement('a');a.download='touge-studio-'+new Date().toISOString().replace(/[:.]/g,'-')+'.png';a.href=renderer.domElement.toDataURL('image/png');a.click();toast('PNG EXPORTED');}
document.querySelector('#startBtn').addEventListener('click',()=>{try{start();}catch(err){console.error('START ENGINE FAILED',err);const box=document.querySelector('#runtimeError')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'runtimeError'}));box.textContent='ENGINE START ERROR: '+(err?.message||String(err));box.style.cssText='position:fixed;z-index:99;left:12px;right:12px;bottom:12px;padding:14px;background:#4a1018;color:white;font:13px monospace;border:1px solid #ff6878';}});document.querySelector('#menuBtn').onclick=()=>state.started?pauseToggle():intro.classList.remove('hidden');document.querySelector('#studioBtn').onclick=enterStudio;document.querySelector('#studioExit').onclick=exitStudio;document.querySelector('#saveShot').onclick=saveStudioShot;document.querySelector('#resetStudio').onclick=resetStudio;document.querySelector('#lensToggle').onclick=toggleStudioLens;document.querySelector('#exposureDown').onclick=()=>changeExposure(-.1);document.querySelector('#exposureUp').onclick=()=>changeExposure(.1);document.querySelector('#hideStudioControls').onclick=()=>studioPanel.classList.toggle('minimal');document.querySelector('#resumeBtn').onclick=pauseToggle;document.querySelector('#restartBtn').onclick=start;
document.querySelector('#exitBtn').onclick=()=>{state.started=false;state.paused=true;pause.classList.add('hidden');hud.classList.add('hidden');intro.classList.remove('hidden');};
const down=(...codes)=>codes.some(c=>keys[c]);
function nearestOnTrack(pos){let best={d:Infinity,t:0,p:null};for(let i=0;i<=220;i++){const t=i/220,p=track.getPointAt(t),d=p.distanceTo(pos);if(d<best.d)best={d,t,p};}return best;}
function nearestOnRoadNetwork(pos){let best={d:Infinity,p:null,halfWidth:2.5};const cx=Math.floor(pos.x/roadCellSize),cz=Math.floor(pos.z/roadCellSize);for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){const bucket=roadSegmentGrid.get((cx+ox)+','+(cz+oz));if(!bucket)continue;for(const seg of bucket){const dx=seg.b.x-seg.a.x,dz=seg.b.z-seg.a.z,l2=dx*dx+dz*dz;if(l2<.001)continue;const u=THREE.MathUtils.clamp(((pos.x-seg.a.x)*dx+(pos.z-seg.a.z)*dz)/l2,0,1);const p=new THREE.Vector3(seg.a.x+dx*u,0,seg.a.z+dz*u);const d=p.distanceTo(pos);if(d<best.d)best={d,p,halfWidth:seg.halfWidth};}}return best;}
function update(dt){
 if(!state.started||state.paused)return;
 state.elapsed+=dt;
 const gas=down('KeyW','ArrowUp')||touch.gas,brake=down('KeyS','ArrowDown')||touch.brake,left=down('KeyA','ArrowLeft')||touch.left,right=down('KeyD','ArrowRight')||touch.right,hand=down('Space','ShiftLeft')||touch.handbrake;
 const steer=(right?1:0)-(left?1:0),speedAbs=Math.abs(state.speed),speedRatio=THREE.MathUtils.clamp(speedAbs/32,0,1);
 if(state.mode==='race'&&state.raceCountdown>0){state.raceCountdown=Math.max(0,state.raceCountdown-dt);state.speed=0;document.querySelector('#raceStatus').textContent=state.raceCountdown>0?String(Math.ceil(state.raceCountdown)):'GO!';}
 else {
  // Speed-sensitive engine, aerodynamic drag and service braking.
  const maxSpeed=state.mode==='race'?52:58;
  const throttle=gas?27*(1-Math.pow(Math.max(0,state.speed)/maxSpeed,1.35)):0;
  const braking=brake?42:0;
  state.speed+=throttle*dt;state.speed-=braking*dt;
  state.speed-=Math.sign(state.speed)*(.018*state.speed*state.speed/Math.max(1,maxSpeed))*dt;
  if(!gas&&!brake)state.speed*=Math.pow(.994,dt*60);
  state.speed=THREE.MathUtils.clamp(state.speed,-8,maxSpeed);
  // A simple tire-force model: steering authority falls with speed, lateral
  // grip builds progressively, and the handbrake releases rear traction.
  const movingSign=Math.sign(state.speed||1);
  const steeringAuthority=THREE.MathUtils.lerp(1.15,.43,speedRatio);
  state.yaw-=steer*steeringAuthority*dt*movingSign*(hand?1.55:1);
  const forward=new THREE.Vector3(-Math.sin(state.yaw),0,-Math.cos(state.yaw));
  const side=new THREE.Vector3(forward.z,0,-forward.x);
  const longitudinal=state.velocity.dot(forward);
  const lateral=state.velocity.dot(side);
  const lateralGrip=hand?1.35:5.8+speedRatio*2.2;
  state.velocity.addScaledVector(side,-lateral*Math.min(1,lateralGrip*dt));
  const targetLongitudinal=state.speed;
  state.velocity.addScaledVector(forward,(targetLongitudinal-longitudinal)*Math.min(1,(gas?2.5:4.2)*dt));
  if(hand&&speedAbs>8&&Math.abs(steer)>.05)state.velocity.addScaledVector(side,steer*speedAbs*.34*dt);
  state.pos.addScaledVector(state.velocity,dt);
  state.slip=THREE.MathUtils.damp(state.slip,Math.atan2(lateral,Math.max(2,speedAbs)),3.5,dt);
  state.drifting=speedAbs>10&&Math.abs(state.slip)>.13&&Math.abs(steer)>.08;
  if(state.drifting)state.score+=Math.round(speedAbs*Math.abs(state.slip)*dt*24);
  const near=nearestOnRoadNetwork(state.pos);
  qaAgent.observeDrive(dt,state,near);
  if(near.p&&near.d>Math.max(1.1,near.halfWidth-1.15)){state.velocity.lerp(new THREE.Vector3(),THREE.MathUtils.clamp(dt*1.15,0,1));state.pos.lerp(near.p,.075);state.speed*=Math.pow(.975,dt*60);}
  if(!near.p||near.d>near.halfWidth+5)state.speed*=Math.pow(.88,dt*60);
  // Checkpoint order and finish state are driven by progress along the actual circuit.
  if(state.mode==='race'&&!state.raceFinished&&state.raceCountdown<=0){
   const routeNear=nearestOnTrack(state.pos);
   const next=raceCheckpoints[state.checkpoint];
   if(next!==undefined&&routeNear.t>=next-.012){state.checkpoint++;document.querySelector('#raceStatus').textContent=state.checkpoint+'/'+raceCheckpoints.length+' CHECKPOINTS';toast('CHECKPOINT '+state.checkpoint);}
   if(state.checkpoint>=raceCheckpoints.length&&routeNear.t>=.965){state.raceFinished=true;state.speed=0;document.querySelector('#raceStatus').textContent='FINISH';toast('RACE COMPLETE');}
  }
 }
 traffic.forEach(v=>{v.t+=v.speed*dt/length;if(v.t>.965)v.t=.045;const f=frame(v.t),p=f.p.clone().addScaledVector(f.side,v.lane);v.car.position.set(p.x,p.y+.03,p.z);v.car.rotation.y=Math.atan2(-f.tan.x,-f.tan.z);v.car.userData.wheels?.forEach(w=>w.rotation.x-=v.speed*dt/.43);if(state.mode==='race'&&v.rival)v.t+=.009*dt;const gap=v.car.position.distanceTo(car.position);if(gap<2.6&&Math.abs(state.speed)>4){state.speed*=.91;state.velocity.multiplyScalar(.88);}});
 car.position.copy(state.pos);car.position.y=state.pos.y+.045+state.bodyBounce;car.rotation.y=state.yaw-state.slip*.48;
 const cornerLoad=THREE.MathUtils.clamp(steer*speedRatio,-1,1);
 car.rotation.z=THREE.MathUtils.damp(car.rotation.z,-cornerLoad*.085-(state.drifting?steer*.045:0),4.2,dt);
 const targetPitch=(brake?.055:0)-(gas?.025:0)+Math.min(0,state.speed)*-.004;
 state.bodyPitch=THREE.MathUtils.damp(state.bodyPitch,targetPitch,5.5,dt);
 car.rotation.x=state.bodyPitch+Math.sin(state.elapsed*speedAbs*.13)*.004;
 state.bodyBounce=THREE.MathUtils.damp(state.bodyBounce,Math.sin(state.elapsed*17)*.012+Math.abs(cornerLoad)*.018,5,dt);
 // Body bounce is applied as an offset from the track surface above, never accumulated frame-to-frame.
 car.userData.wheels.forEach(w=>{
  w.pivot.rotation.y=w.z<0?steer*.34:0;
  w.pivot.rotation.x-=state.speed*dt/.43;
  const suspensionLoad=(w.z<0?(brake?.045:gas?-.018:0):(gas?.035:brake?-.018:0));
  w.pivot.position.y=w.restY+Math.sin(state.elapsed*speedAbs*.16+w.phase)*.012-Math.abs(cornerLoad)*.025+suspensionLoad;
 });
 document.querySelector('#speed').textContent=String(Math.round(Math.abs(state.speed)*3.6)).padStart(3,'0');
 document.querySelector('#score').textContent=String(state.score).padStart(6,'0');
 document.querySelector('#gear').textContent=String(Math.max(1,Math.min(6,Math.floor(Math.abs(state.speed)/8)+1)));
 document.querySelector('#timer').textContent='TIME '+new Date(state.elapsed*1000).toISOString().slice(14,19);
 document.querySelector('#driftTag').classList.toggle('on',state.drifting);
}
const cameraOffsets=[new THREE.Vector3(0,5.6,12.8),new THREE.Vector3(0,2.8,6.8),new THREE.Vector3(0,10.5,18)];
const clock=new THREE.Clock();
renderer.setAnimationLoop(()=>{const rawDt=clock.getDelta();const dt=Math.min(rawDt,.04);qaAgent.observeFrame(rawDt,state);update(dt);updateAudio({speed:state.speed,throttle:down('KeyW','ArrowUp')||touch.gas,drifting:state.drifting,active:state.started&&!state.paused&&!state.studio,gear:Math.max(1,Math.min(6,Math.floor(Math.abs(state.speed)/8)+1))});if(state.studio){const cp=Math.cos(state.studioPitch),sp=Math.sin(state.studioPitch),sy=Math.sin(state.studioYaw),cy=Math.cos(state.studioYaw);const target=car.position.clone().add(new THREE.Vector3(0,1,0));const desired=target.clone().add(new THREE.Vector3(sy*cp*state.studioDistance,sp*state.studioDistance,cy*cp*state.studioDistance));camera.position.lerp(desired,.16);camera.lookAt(target);camera.fov=state.studioFov;camera.updateProjectionMatrix();}else{const offset=cameraOffsets[state.camera].clone().applyAxisAngle(new THREE.Vector3(0,1,0),state.yaw);camera.position.lerp(car.position.clone().add(offset),.12);const look=car.position.clone().add(new THREE.Vector3(0,1.1,0)).add(new THREE.Vector3(-Math.sin(state.yaw),0,-Math.cos(state.yaw)).multiplyScalar(5));camera.lookAt(look);}train.position.x=19+Math.sin(performance.now()*.00018)*1.4;dragon.position.y=31+Math.sin(performance.now()*.00055)*1.5;dragon.rotation.z=Math.sin(performance.now()*.0003)*.045;const rp=rain.geometry.attributes.position;for(let i=0;i<rainCount;i++){const k=i*6;rp.array[k+1]-=24*dt;rp.array[k+4]-=24*dt;if(rp.array[k+4]<-8){const x=(Math.random()-.5)*48,y=14+Math.random()*9,z=-4-Math.random()*48,streak=.48+Math.random()*.42;rp.array[k]=x;rp.array[k+1]=y;rp.array[k+2]=z;rp.array[k+3]=x-.10;rp.array[k+4]=y-streak;rp.array[k+5]=z+.04;}}rp.needsUpdate=true;const mp=roadMist.geometry.attributes.position;for(let i=0;i<mistCount;i++){mp.array[i*3+1]+=.002;if(mp.array[i*3+1]>2){mp.array[i*3+1]=.12;mp.array[i*3+2]=-Math.random()*420;}}mp.needsUpdate=true;updatePlateauCity(plateauTiles,camera,renderer);composer.render();});
renderer.domElement.addEventListener('pointerdown',e=>{if(!state.studio)return;state.studioDragging=true;state.lastPointerX=e.clientX;state.lastPointerY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});renderer.domElement.addEventListener('pointermove',e=>{if(!state.studio||!state.studioDragging)return;const dx=e.clientX-state.lastPointerX,dy=e.clientY-state.lastPointerY;state.lastPointerX=e.clientX;state.lastPointerY=e.clientY;state.studioYaw-=dx*.006;state.studioPitch=THREE.MathUtils.clamp(state.studioPitch+dy*.004,-.05,1.15);});renderer.domElement.addEventListener('pointerup',()=>state.studioDragging=false);renderer.domElement.addEventListener('pointercancel',()=>state.studioDragging=false);renderer.domElement.addEventListener('wheel',e=>{if(!state.studio)return;e.preventDefault();state.studioDistance=THREE.MathUtils.clamp(state.studioDistance+e.deltaY*.012,4,24);},{passive:false});
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();qaAgent.event('webgl_context_lost');});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.2));composer.setSize(innerWidth,innerHeight);bloomPass.setSize(innerWidth,innerHeight);});
