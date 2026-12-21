const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

function standard(THREE,color,roughness=.55,metalness=.1,extras={}){
  return new THREE.MeshStandardMaterial({color,roughness,metalness,...extras});
}
function mesh(THREE,geometry,material,parent,position=[0,0,0],scale=null){
  const object=new THREE.Mesh(geometry,material);
  object.position.set(...position);
  if(scale)object.scale.set(...scale);
  object.castShadow=true;object.receiveShadow=true;parent.add(object);return object;
}
function bar(THREE,material,parent,start,end,radius=.035){
  const a=new THREE.Vector3(...start),b=new THREE.Vector3(...end),delta=new THREE.Vector3().subVectors(b,a);
  const object=mesh(THREE,new THREE.CylinderGeometry(radius,radius,delta.length(),8),material,parent);
  object.position.copy(a).add(b).multiplyScalar(.5);
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return object;
}
function panel(THREE,material,parent,vertices){
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices.flat(),3));
  geometry.setIndex([0,1,2,0,2,3]);geometry.computeVertexNormals();
  const surface=mesh(THREE,geometry,material,parent);surface.material.side=THREE.DoubleSide;return surface;
}

/** Build an original, composed drift-car mesh. Coordinates are meters, nose is +Z. */
export function createCar3D(THREE,preset,color){
  if(!THREE||!preset)throw new TypeError('createCar3D requires Three.js and a car preset');
  const group=new THREE.Group(),bodyRig=new THREE.Group();group.add(bodyRig);
  const paint=new THREE.MeshPhysicalMaterial({color:color||'#dce4df',roughness:.26,metalness:.68,clearcoat:.85,clearcoatRoughness:.2});
  const darkPaint=standard(THREE,new THREE.Color(color||'#dce4df').multiplyScalar(.69),.3,.55);
  const glass=standard(THREE,'#15282b',.18,.25,{transparent:true,opacity:.88});
  const rubber=standard(THREE,'#111414',.88,.02),rubberSide=standard(THREE,'#1d2221',.84,.04);
  const metal=standard(THREE,'#9da8a4',.24,.86),black=standard(THREE,'#080b0c',.4,.42);
  const headlight=standard(THREE,'#d9edff',.18,.25,{emissive:'#82bcff',emissiveIntensity:1.55});
  const taillight=standard(THREE,'#70231d',.25,.25,{emissive:'#ff3b23',emissiveIntensity:.75});
  const wheelbase=clamp(preset.wheelbase||2.6,2.4,2.9),halfWheelbase=wheelbase/2;
  const wheelTrack=preset.name==='Vandal V8'?.88:.84,frontZ=halfWheelbase,rearZ=-halfWheelbase;
  const length=wheelbase+1.25,width=preset.name==='Vandal V8'?1.93:1.82;

  // Soft-edged fender/body sections create a car silhouette rather than a box.
  const sections=[
    {z:-length/2,w:width*.40,b:.43,t:.74},{z:-length*.39,w:width*.49,b:.42,t:.89},
    {z:-length*.18,w:width*.50,b:.43,t:.96},{z:length*.25,w:width*.49,b:.43,t:.94},
    {z:length*.43,w:width*.46,b:.45,t:.82},{z:length/2,w:width*.38,b:.47,t:.68}
  ];
  const ring=[];
  for(const s of sections){const ch=s.t-s.b;ring.push(
    [-s.w*.72,s.b,s.z],[-s.w,s.b+ch*.18,s.z],[-s.w,s.b+ch*.78,s.z],[-s.w*.74,s.t,s.z],
    [s.w*.74,s.t,s.z],[s.w,s.b+ch*.78,s.z],[s.w,s.b+ch*.18,s.z],[s.w*.72,s.b,s.z]
  )}
  const bodyGeometry=new THREE.BufferGeometry(),indices=[];
  bodyGeometry.setAttribute('position',new THREE.Float32BufferAttribute(ring.flat(),3));
  for(let r=0;r<sections.length-1;r++)for(let q=0;q<8;q++){const a=r*8+q,b=r*8+(q+1)%8,c=(r+1)*8+q,d=(r+1)*8+(q+1)%8;indices.push(a,b,c,b,d,c)}
  bodyGeometry.setIndex(indices);bodyGeometry.computeVertexNormals();
  mesh(THREE,bodyGeometry,paint,bodyRig);
  mesh(THREE,new THREE.BoxGeometry(width*.77,.12,length*.75),black,bodyRig,[0,.40,-.02]);

  // Hood, trunk, skirts, bumpers and a restrained deck lip.
  mesh(THREE,new THREE.BoxGeometry(width*.78,.13,length*.31),paint,bodyRig,[0,.83,length*.31]);
  mesh(THREE,new THREE.BoxGeometry(width*.80,.14,length*.23),paint,bodyRig,[0,.82,-length*.34]);
  mesh(THREE,new THREE.BoxGeometry(width*.91,.15,.13),darkPaint,bodyRig,[0,.49,length*.49]);
  mesh(THREE,new THREE.BoxGeometry(width*.91,.14,.15),darkPaint,bodyRig,[0,.49,-length*.49]);
  for(const side of [-1,1]){
    mesh(THREE,new THREE.BoxGeometry(.09,.14,wheelbase*.79),darkPaint,bodyRig,[side*(width*.47),.51,.02]);
    mesh(THREE,new THREE.BoxGeometry(.08,.09,.62),black,bodyRig,[side*(width*.47),.82,-length*.40]);
    mesh(THREE,new THREE.BoxGeometry(.08,.04,.16),metal,bodyRig,[side*(width*.50),.88,.06]);
  }

  // Cabin with sloping, tinted front and rear glass and visible pillars.
  const roofZ=-.10,roofY=1.40,roofWidth=width*.69,hoodY=.82;
  mesh(THREE,new THREE.BoxGeometry(roofWidth,.16,wheelbase*.53),paint,bodyRig,[0,roofY,roofZ]);
  const frontLower=frontZ-.19,rearLower=rearZ+.20,frontUpper=roofZ+wheelbase*.30,rearUpper=roofZ-wheelbase*.30;
  panel(THREE,glass,bodyRig,[[-roofWidth*.48,roofY-.04,frontUpper],[roofWidth*.48,roofY-.04,frontUpper],[width*.40,hoodY+.10,frontLower],[-width*.40,hoodY+.10,frontLower]]);
  panel(THREE,glass,bodyRig,[[roofWidth*.47,roofY-.04,rearUpper],[-roofWidth*.47,roofY-.04,rearUpper],[-width*.39,hoodY+.10,rearLower],[width*.39,hoodY+.10,rearLower]]);
  for(const side of [-1,1]){
    const edge=side*(width*.45),top=side*(roofWidth*.49);
    bar(THREE,paint,bodyRig,[edge,.81,frontLower],[top,roofY-.02,frontUpper],.055);
    bar(THREE,paint,bodyRig,[top,roofY-.02,rearUpper],[edge,.81,rearLower],.055);
    bar(THREE,paint,bodyRig,[edge,.81,rearLower],[edge,.82,frontLower],.045);
    const y0=.88,y1=1.33,z0=rearLower+.08,z1=frontLower-.08;
    panel(THREE,glass,bodyRig,[[top,y1,rearUpper+.10],[top,y1,frontUpper-.10],[edge,y0,z1],[edge,y0,z0]]);
    bar(THREE,paint,bodyRig,[edge,.84,-.05],[top,roofY,.02],.035);
    mesh(THREE,new THREE.BoxGeometry(.14,.08,.19),darkPaint,bodyRig,[side*(width*.51),.94,.69]);
    mesh(THREE,new THREE.BoxGeometry(.07,.04,.24),metal,bodyRig,[side*(width*.501),.82,-.36]);
  }

  // Lamps, grille, mirrors, exhaust tips, and subtle hood detail.
  for(const side of [-1,1]){
    mesh(THREE,new THREE.BoxGeometry(.29,.08,.10),headlight,bodyRig,[side*width*.29,.70,length*.455]);
    mesh(THREE,new THREE.BoxGeometry(.34,.08,.10),taillight,bodyRig,[side*width*.28,.69,-length*.455]);
    mesh(THREE,new THREE.CylinderGeometry(.035,.035,.15,12),metal,bodyRig,[side*.55,.50,-length*.50],[1,1,1]).rotation.x=Math.PI/2;
    mesh(THREE,new THREE.BoxGeometry(.025,.025,length*.22),darkPaint,bodyRig,[side*.29,.902,length*.20]);
  }
  mesh(THREE,new THREE.BoxGeometry(.58,.13,.035),black,bodyRig,[0,.58,length*.505]);
  mesh(THREE,new THREE.BoxGeometry(.73,.09,.04),darkPaint,bodyRig,[0,.92,-length*.43]);
  mesh(THREE,new THREE.BoxGeometry(.38,.09,.05),headlight,bodyRig,[0,.89,-length*.43]);

  // Four individual wheels with rotating tires, hubs, and 5-spoke rims.
  const wheels=[];
  for(const z of [frontZ,rearZ])for(const side of [-1,1]){
    const steerPivot=new THREE.Group();steerPivot.position.set(side*(wheelTrack+.04),.39,z);group.add(steerPivot);
    const spinPivot=new THREE.Group();steerPivot.add(spinPivot);
    const tyre=mesh(THREE,new THREE.CylinderGeometry(.345,.345,.27,28,1),rubber,spinPivot);
    tyre.rotation.z=Math.PI/2;
    const outer=side>0?.14:-.14;
    const hub=mesh(THREE,new THREE.CylinderGeometry(.205,.205,.285,24),rubberSide,spinPivot,[outer,0,0]);hub.rotation.z=Math.PI/2;
    const faceX=side>0?.15:-.15;
    const rim=mesh(THREE,new THREE.CylinderGeometry(.171,.171,.29,24),metal,spinPivot,[faceX,0,0]);rim.rotation.z=Math.PI/2;
    const cap=mesh(THREE,new THREE.CylinderGeometry(.065,.065,.30,16),black,spinPivot,[side*.158,0,0]);cap.rotation.z=Math.PI/2;
    for(let i=0;i<5;i++){
      const spoke=new THREE.Mesh(new THREE.BoxGeometry(.035,.28,.045),metal);spoke.position.set(side*.16,0,0);spoke.rotation.x=i*Math.PI/5;spoke.castShadow=true;spinPivot.add(spoke);
    }
    wheels.push({steerPivot,spinPivot,front:z===frontZ,side});
  }

  const underglow=new THREE.Mesh(new THREE.PlaneGeometry(2.2,wheelbase+1.3),standard(THREE,color||'#dce4df',.7,.1,{transparent:true,opacity:.08,emissive:color||'#dce4df',emissiveIntensity:.4}));
  underglow.rotation.x=-Math.PI/2;underglow.position.y=.12;group.add(underglow);
  const radius=.345,maxSteer=clamp((preset.steer||.62)*.78,.38,.62);
  return {group,update(car,dt=1/60){
    if(!car)return;
    group.position.set(car.x*.1,0,car.y*.1);
    group.rotation.y=Math.PI/2-car.yaw;
    const speed=Math.hypot(car.vx||0,car.vy||0),slip=car.slip||0;
    bodyRig.rotation.z=clamp(-slip*.075-(car.steer||0)*.025,-.13,.13);
    bodyRig.rotation.x=clamp((car.brake||0)*.045-(car.throttle||0)*.025,-.05,.07);
    bodyRig.position.y=Math.sin((car.travel||0)*1.8)*.008;
    for(const wheel of wheels){
      wheel.steerPivot.rotation.y=wheel.front?-(car.steer||0)*maxSteer:0;
      wheel.spinPivot.rotation.x=-(car.travel||0)/radius;
      wheel.steerPivot.position.y=.39+Math.sin((car.travel||0)*2+wheel.side)*.008;
    }
  }};
}
