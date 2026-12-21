import * as THREE from './vendor/three.module.js';
import {createTrack3D} from './track3d.js';
import {createCar3D} from './car3d.js';

const WORLD_SCALE=.1,UP=new THREE.Vector3(0,1,0);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const smoothAngle=(from,to,amount)=>from+wrapAngle(to-from)*amount;
function disposeTree(root){const geometries=new Set(),materials=new Set(),textures=new Set();root.traverse(object=>{if(object.geometry)geometries.add(object.geometry);for(const material of(Array.isArray(object.material)?object.material:object.material?[object.material]:[])){materials.add(material);for(const value of Object.values(material))if(value?.isTexture)textures.add(value)}});for(const texture of textures)texture.dispose();for(const material of materials)material.dispose();for(const geometry of geometries)geometry.dispose()}

export function create3DRenderer(host,track,preset,carIndex=0){
  if(!host)throw new Error('3D viewport element is missing.');
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));
  renderer.setSize(host.clientWidth||1280,host.clientHeight||720,false);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.domElement.className='scene-canvas';
  host.replaceChildren(renderer.domElement);

  const scene=new THREE.Scene();
  const skyColor=track.id==='neon'?0x141b2a:track.wet?0x26373d:track.decor==='mountain'?0x233541:0x34423e;
  scene.background=new THREE.Color(skyColor);
  scene.fog=new THREE.FogExp2(skyColor,track.id==='neon'?.007:.0085);
  const camera=new THREE.PerspectiveCamera(62,(host.clientWidth||1280)/(host.clientHeight||720),.08,420);
  const fill=new THREE.HemisphereLight(track.id==='neon'?0x9ca8da:0xc2d6d6,0x151b18,track.id==='neon'?1.0:1.55);scene.add(fill);
  const sun=new THREE.DirectionalLight(track.id==='neon'?0x96a8ff:0xffe6c1,track.id==='neon'?1.75:2.55);
  sun.position.set(-34,55,18);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-80;sun.shadow.camera.right=80;sun.shadow.camera.top=72;sun.shadow.camera.bottom=-72;sun.shadow.camera.near=.5;sun.shadow.camera.far=150;sun.shadow.bias=-.0002;scene.add(sun);sun.target.position.set(60,0,35);scene.add(sun.target);
  if(track.id==='neon'){const magenta=new THREE.PointLight(0xd94eec,75,48,1.7);magenta.position.set(50,9,25);scene.add(magenta);const cyan=new THREE.PointLight(0x43d9f3,55,40,1.8);cyan.position.set(93,7,50);scene.add(cyan)}

  let trackRoot=createTrack3D(THREE,track);scene.add(trackRoot);
  const paint=['#dce4df','#668c9b','#b35b40','#d7c864','#794d63'][carIndex%5];
  const carView=createCar3D(THREE,preset,paint);scene.add(carView.group);

  const markCapacity=1800;
  const markMaterial=new THREE.MeshStandardMaterial({color:'#101311',roughness:1,transparent:true,opacity:.63,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const marks=new THREE.InstancedMesh(new THREE.BoxGeometry(.095,.018,.78),markMaterial,markCapacity);marks.name='rubber-marks';marks.count=0;marks.frustumCulled=false;scene.add(marks);
  const smokeCapacity=110;
  const smokeMaterial=new THREE.MeshStandardMaterial({color:'#b8c2c0',roughness:1,transparent:true,opacity:.24,depthWrite:false});
  const smoke=new THREE.InstancedMesh(new THREE.SphereGeometry(1,9,7),smokeMaterial,smokeCapacity);smoke.name='drift-smoke';smoke.count=0;smoke.frustumCulled=false;scene.add(smoke);
  const dummy=new THREE.Object3D();
  const resize=()=>{const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)};
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);window.addEventListener('resize',resize);
  let cameraYaw=0,hasCamera=false;

  function update(car,markData=[],smokeData=[],dt=1/60){
    if(!car)return;
    carView.update(car,dt);
    const speed=Math.hypot(car.vx,car.vy),heading=car.yaw;
    const velocityYaw=speed>1.5?Math.atan2(car.vy,car.vx):heading;
    const blend=speed>1.5?clamp(Math.abs(wrapAngle(velocityYaw-heading))*.25,0,.24):0;
    const viewYaw=heading+wrapAngle(velocityYaw-heading)*blend;
    if(!hasCamera){cameraYaw=viewYaw;hasCamera=true}else cameraYaw=smoothAngle(cameraYaw,viewYaw,1-Math.exp(-dt*2.7));
    const px=car.x*WORLD_SCALE,pz=car.y*WORLD_SCALE;
    const followDistance=9.6+clamp(speed*.025,0,2.1);
    const targetX=px+Math.cos(cameraYaw)*1.5,targetZ=pz+Math.sin(cameraYaw)*1.5;
    const wanted=new THREE.Vector3(px-Math.cos(cameraYaw)*followDistance,2.55+clamp(speed*.006,0,.32),pz-Math.sin(cameraYaw)*followDistance);
    const cameraBlend=1-Math.exp(-dt*5.2);camera.position.lerp(wanted,cameraBlend);
    camera.lookAt(targetX,1.05,targetZ);
    camera.fov+=(62+clamp(speed*.16,0,12)-camera.fov)*(1-Math.exp(-dt*1.6));camera.updateProjectionMatrix();

    const markCount=Math.min(markData.length,markCapacity),start=Math.max(0,markData.length-markCount);
    for(let i=0;i<markCount;i++){const m=markData[start+i];dummy.position.set(m.x*WORLD_SCALE,.205,m.y*WORLD_SCALE);dummy.rotation.set(0,Math.PI/2-m.yaw,0);dummy.scale.set(1,Math.max(.18,m.life),1);dummy.updateMatrix();marks.setMatrixAt(i,dummy.matrix)}
    marks.count=markCount;marks.instanceMatrix.needsUpdate=true;
    const smokeCount=Math.min(smokeData.length,smokeCapacity),smokeStart=Math.max(0,smokeData.length-smokeCount);
    for(let i=0;i<smokeCount;i++){const p=smokeData[smokeStart+i],scale=(p.r||6)*WORLD_SCALE;dummy.position.set(p.x*WORLD_SCALE,.45+(1-clamp(p.life,0,1))*1.6,p.y*WORLD_SCALE);dummy.rotation.set(0,0,0);dummy.scale.set(scale*1.2,scale*.72,scale*1.2);dummy.updateMatrix();smoke.setMatrixAt(i,dummy.matrix);smoke.setColorAt(i,new THREE.Color().setRGB(.62,.67,.67).multiplyScalar(clamp(p.life,0,1)))}
    smoke.count=smokeCount;smoke.instanceMatrix.needsUpdate=true;if(smoke.instanceColor)smoke.instanceColor.needsUpdate=true;
  }
  function render(){renderer.render(scene,camera)}
  function setTrack(next){if(next===track)return;scene.remove(trackRoot);disposeTree(trackRoot);track=next;const color=track.id==='neon'?0x141b2a:track.wet?0x26373d:track.decor==='mountain'?0x233541:0x34423e;scene.background.set(color);scene.fog.color.set(color);trackRoot=createTrack3D(THREE,track);scene.add(trackRoot)}
  function dispose(){resizeObserver.disconnect();window.removeEventListener('resize',resize);disposeTree(scene);renderer.dispose();host.replaceChildren()}
  return {scene,camera,renderer,update,render,setTrack,dispose};
}
