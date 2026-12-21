// Original top-down circuits for the first browser drift build.
// World coordinates are 1280x720. Each route is a closed, generously wide loop.
export const TRACKS = [
  {id:'harbor',name:'Старый порт',subtitle:'Сухой асфальт · набережная',sky:'#16242a',road:'#343a39',grip:1.02,wet:false,points:[[180,170],[410,120],[790,130],[1050,210],[1100,420],[960,560],[630,590],[300,530],[150,390]],decor:'harbor'},
  {id:'pass',name:'Горный перевал',subtitle:'Шпильки · холодный воздух',sky:'#172329',road:'#383d3a',grip:.91,wet:false,points:[[170,560],[250,470],[210,365],[350,300],[300,200],[460,150],[590,220],[720,145],[880,190],[950,300],[1080,350],[1030,480],[900,560],[710,520],[550,600],[370,540]],decor:'mountain'},
  {id:'foundry',name:'Литейный цех',subtitle:'Широкие дуги · бетон',sky:'#211d1c',road:'#393634',grip:.96,wet:false,points:[[190,170],[480,150],[640,225],[800,145],[1090,180],[1050,330],[850,360],[790,510],[1050,550],[1020,620],[650,600],[480,500],[250,560],[160,420],[360,360],[380,260]],decor:'foundry'},
  {id:'neon',name:'Неоновая миля',subtitle:'Ночной спринт · ровное покрытие',sky:'#101725',road:'#292c39',grip:1.08,wet:false,points:[[150,360],[210,210],[370,130],[570,170],[690,270],[850,160],[1050,190],[1120,340],[1030,500],[850,560],[680,470],[500,590],[300,540],[180,470]],decor:'neon'},
  {id:'rain',name:'Дождевой док',subtitle:'Мокрый бетон · низкое сцепление',sky:'#172327',road:'#303a3b',grip:.68,wet:true,points:[[160,180],[390,130],[650,180],[920,130],[1100,240],[1040,380],[1110,530],[890,590],[660,540],[470,610],[250,550],[150,400],[320,340],[360,240],[570,280],[760,240],[900,330],[800,440],[580,420],[430,470],[290,410]],decor:'rain'}
];

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const segmentDistance=(px,py,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],q=clamp(((px-a[0])*dx+(py-a[1])*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(px-a[0]-q*dx,py-a[1]-q*dy)};
export function getTrackLimits(track){return {width:track.id==='rain'?72:86,points:track.points};}
export function getStart(track){const a=track.points[0],b=track.points[1];return {x:a[0],y:a[1],angle:Math.atan2(b[1]-a[1],b[0]-a[0])};}
function centerlineDistance(track,x,y){let d=Infinity;for(let i=0;i<track.points.length;i++)d=Math.min(d,segmentDistance(x,y,track.points[i],track.points[(i+1)%track.points.length]));return d}
export function isOnTrack(track,x,y){return centerlineDistance(track,x,y)<getTrackLimits(track).width*.48}
export function sampleSurface(track,x,y){const width=getTrackLimits(track).width;return isOnTrack(track,x,y)?track.grip:(track.wet?.38:.58);}

function path(ctx,pts){ctx.beginPath();ctx.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);ctx.closePath()}
function strokeLoop(ctx,pts,width,color){ctx.save();ctx.lineJoin='round';ctx.lineCap='round';path(ctx,pts);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();ctx.restore()}
function scenery(ctx,t){
  ctx.save();
  for(let i=0;i<18;i++){const x=(i*173+71)%1280,y=(i*97+53)%720;
    ctx.fillStyle=i%2?'#253235':'#29383a';ctx.globalAlpha=.72;
    if(t.decor==='harbor'){ctx.fillRect(x,y,54,24);ctx.fillStyle='#b78458';ctx.fillRect(x+4,y+4,12,16);ctx.fillRect(x+22,y+4,12,16)}
    else if(t.decor==='mountain'){ctx.beginPath();ctx.arc(x,y,12+i%4*3,0,Math.PI*2);ctx.fill();ctx.fillStyle='#687368';ctx.fillRect(x-2,y-2,4,4)}
    else if(t.decor==='foundry'){ctx.fillRect(x,y,39,30);ctx.fillStyle='#9d6040';ctx.fillRect(x+7,y-12,7,18)}
    else if(t.decor==='neon'){ctx.shadowBlur=14;ctx.shadowColor=i%2?'#36cbd0':'#dc4eb9';ctx.fillStyle=i%2?'#36cbd0':'#dc4eb9';ctx.fillRect(x,y,5,30)}
    else {ctx.fillRect(x,y,48,20);ctx.strokeStyle='#799397';ctx.beginPath();ctx.moveTo(x,y+24);ctx.lineTo(x+48,y+24);ctx.stroke()}
  }
  ctx.restore();
}
export function drawTrack(ctx,track,time=0){
  ctx.save();ctx.fillStyle=track.sky;ctx.fillRect(0,0,1280,720);scenery(ctx,track);
  const pts=track.points;
  strokeLoop(ctx,pts,getTrackLimits(track).width+18,'#111719');
  strokeLoop(ctx,pts,getTrackLimits(track).width+9,track.wet?'#718184':'#837e70');
  strokeLoop(ctx,pts,getTrackLimits(track).width,track.road);
  ctx.save();ctx.setLineDash([12,14]);ctx.lineWidth=2;ctx.strokeStyle=track.wet?'#9fb5b5':'#b0a78b';ctx.globalAlpha=.42;path(ctx,pts);ctx.stroke();ctx.restore();
  // Start/finish stripe on the first segment.
  const p=pts[0],n=pts[1],ang=Math.atan2(n[1]-p[1],n[0]-p[0]);ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(ang+Math.PI/2);for(let i=-3;i<4;i++){ctx.fillStyle=i%2?'#e7e1d3':'#252a29';ctx.fillRect(i*9,-getTrackLimits(track).width*.45,9,10)}ctx.restore();
  if(track.wet){ctx.globalAlpha=.16;ctx.fillStyle='#a5c5c6';for(let i=0;i<30;i++){const x=(i*113+time*15)%1280,y=(i*67+time*31)%720;ctx.fillRect(x,y,2,11)}ctx.globalAlpha=1}
  ctx.restore();
}
