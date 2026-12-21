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
