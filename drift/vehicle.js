const presets = [
  {name:'Kitsune R', power:238, torque:320, mass:1240, wheelbase:2.55, steer:.68, grip:1.04, inertia:1.02, gears:[3.18,2.12,1.52,1.18,.92], final:4.1, diff:.82, rearBias:1.28},
  {name:'Mizuchi S', power:286, torque:365, mass:1480, wheelbase:2.72, steer:.61, grip:1.12, inertia:1.2, gears:[3.45,2.24,1.58,1.19,.88], final:3.9, diff:.72, rearBias:1.15},
  {name:'Ironwood 68', power:312, torque:430, mass:1510, wheelbase:2.48, steer:.73, grip:.94, inertia:.92, gears:[2.95,1.88,1.32,1.0,.78], final:4.3, diff:.9, rearBias:1.4},
  {name:'Asterion GT', power:405, torque:480, mass:1390, wheelbase:2.62, steer:.58, grip:1.2, inertia:1.12, gears:[3.1,2.05,1.48,1.12,.86], final:3.7, diff:.68, rearBias:1.12},
  {name:'Vandal V8', power:465, torque:620, mass:1660, wheelbase:2.85, steer:.64, grip:.98, inertia:1.35, gears:[2.75,1.85,1.35,1.0,.72], final:3.6, diff:.88, rearBias:1.52}
];
export const CAR_PRESETS = presets.map(p=>Object.freeze({...p,gears:Object.freeze([...p.gears])}));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function createCar(index=0){const p=CAR_PRESETS[((index%presets.length)+presets.length)%presets.length];return {preset:p,x:0,y:0,vx:0,vy:0,yaw:0,yawRate:0,steer:0,throttle:0,brake:0,gear:1,rpm:950,clutch:1,slip:0,frontLoad:.5,rearLoad:.5,handbrake:false,travel:0,scoreAngle:0};}
export function stepCar(c,input={},dt=1/60,surfaceGrip=1){const p=c.preset;dt=clamp(dt,0,1/30);const throttle=clamp(input.throttle||0,0,1),brake=clamp(input.brake||0,0,1),steer=clamp(input.steer||0,-1,1),hand=!!input.handbrake;
 // Fixed small substeps keep tire forces stable across render rates.
 const n=Math.max(1,Math.ceil(dt/(1/120))),h=dt/n;
 for(let i=0;i<n;i++){
  const fwdX=Math.cos(c.yaw),fwdY=Math.sin(c.yaw),sideX=-fwdY,sideY=fwdX;
  const longitudinal=c.vx*fwdX+c.vy*fwdY,lateral=c.vx*sideX+c.vy*sideY,speed=Math.hypot(c.vx,c.vy);
  const ratio=p.gears[c.gear-1]||p.gears.at(-1),wheelRpm=Math.abs(longitudinal)*ratio*p.final*46;
  c.rpm=clamp(950+wheelRpm*0.72+throttle*600,900,7600);
  const torqueCurve=clamp(1-Math.abs(c.rpm-4800)/6200,.45,1),drive=throttle*p.torque*ratio*p.final*.00135*torqueCurve/c.preset.mass*1300;
  c.frontLoad=clamp(.5-longitudinal*.0008,.36,.66); c.rearLoad=1-c.frontLoad;
  const grip=Math.max(.15,p.grip*surfaceGrip),rearGrip=grip*(hand?.3:1)*p.rearBias;
  const sideForce=clamp(-lateral*4.4,-grip*8,grip*8)*c.frontLoad+clamp(-lateral*2.7,-rearGrip*8,rearGrip*8)*c.rearLoad;
  c.vx+=(fwdX*(drive-brake*longitudinal*2.4)-sideX*sideForce)*h; c.vy+=(fwdY*(drive-brake*longitudinal*2.4)-sideY*sideForce)*h;
  c.yawRate+=(steer*c.steer*p.steer*clamp(speed/4,0,1.5)-c.yawRate*(.9+p.inertia*.22))*h;
  c.yaw+=c.yawRate*h; const rolling=Math.exp(-(.10+brake*.8+(throttle<.03?.13:0))*h);c.vx*=rolling;c.vy*=rolling;
  c.x+=c.vx*h;c.y+=c.vy*h;
 }
 c.steer+=(steer-c.steer)*Math.min(1,dt*8);c.throttle=throttle;c.brake=brake;c.handbrake=hand;
 c.slip=Math.atan2(c.vx*(-Math.sin(c.yaw))+c.vy*Math.cos(c.yaw),Math.max(1,Math.abs(c.vx*Math.cos(c.yaw)+c.vy*Math.sin(c.yaw))));c.scoreAngle=Math.abs(c.slip);c.travel+=Math.hypot(c.vx,c.vy)*dt;
 return c;
}
