const SCALE = 0.1;

function makeRibbon(THREE, samples, halfWidth, topY, depth) {
  const positions = [], uvs = [], indices = [];
  const rows = samples.length;
  const addPair = (left, right, y) => {
    positions.push(left.x, y, left.z, right.x, y, right.z);
    uvs.push(0, y * 0.08, 1, y * 0.08);
  };
  const sides = samples.map(s => ({ x: -s.tangent.z, z: s.tangent.x }));
  for (let i = 0; i < rows; i++) {
    const s = samples[i], n = sides[i];
    addPair({ x: s.point.x + n.x * halfWidth, z: s.point.z + n.z * halfWidth },
      { x: s.point.x - n.x * halfWidth, z: s.point.z - n.z * halfWidth }, topY);
  }
  const topCount = positions.length / 3;
  for (let i = 0; i < rows - 1; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    indices.push(a, c, b, b, c, d);
  }
  // Bottom slab and the two long outer faces give the road a visible edge thickness.
  const topPositions = positions.slice();
  const topUvs = uvs.slice();
  for (let i = 0; i < topPositions.length; i += 3) {
    positions.push(topPositions[i], topY - depth, topPositions[i + 2]);
    uvs.push(topUvs[(i / 3) * 2], topUvs[(i / 3) * 2 + 1]);
  }
  const bottomStart = topCount;
  for (let i = 0; i < rows - 1; i++) {
    const a = bottomStart + i * 2, b = a + 1, c = a + 2, d = a + 3;
    indices.push(a, b, c, b, d, c);
    // left outer side
    indices.push(i * 2, bottomStart + i * 2, (i + 1) * 2,
      bottomStart + i * 2, bottomStart + (i + 1) * 2, (i + 1) * 2);
    // right outer side
    indices.push(i * 2 + 1, (i + 1) * 2 + 1, bottomStart + i * 2 + 1,
      bottomStart + i * 2 + 1, (i + 1) * 2 + 1, bottomStart + (i + 1) * 2 + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices); g.computeVertexNormals();
  return g;
}

function addInstancedRun(THREE, group, samples, side, halfWidth, geometry, material, lift, stride = 1, sideShift = 0) {
  const count = Math.ceil(samples.length / stride);
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  const dummy = new THREE.Object3D(); let placed = 0;
  for (let i = 0; i < samples.length; i += stride) {
    const s = samples[i], n = { x: -s.tangent.z, z: s.tangent.x };
    dummy.position.set(s.point.x + n.x * side * (halfWidth + sideShift), lift, s.point.z + n.z * side * (halfWidth + sideShift));
    dummy.rotation.set(0, -Math.atan2(s.tangent.z, s.tangent.x), 0);
    dummy.updateMatrix(); mesh.setMatrixAt(placed++, dummy.matrix);
  }
  mesh.count = placed; mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
  return mesh;
}

function makeProp(THREE, group, position, type, palette, seed) {
  const prop = new THREE.Group(); prop.position.copy(position); group.add(prop);
  const random = (n) => { const x = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
  const mesh = (geometry, material, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); m.scale.set(sx, sy, sz);
    m.castShadow = true; m.receiveShadow = true; prop.add(m); return m;
  };
  if (type === 'mountain') {
    const trunk = new THREE.MeshStandardMaterial({ color: '#40392f', roughness: 1 });
    const pine = new THREE.MeshStandardMaterial({ color: random(1) > .5 ? '#526c63' : '#354e49', roughness: .92 });
    mesh(new THREE.CylinderGeometry(.13, .22, 1.65, 6), trunk, 0, .8, 0);
    mesh(new THREE.ConeGeometry(.9, 2.4, 7), pine, 0, 2.25, 0);
    mesh(new THREE.ConeGeometry(.64, 1.8, 7), pine, 0, 3.15, 0);
    prop.scale.setScalar(.85 + random(2) * .65);
  } else if (type === 'harbor' || type === 'rain') {
    const material = new THREE.MeshStandardMaterial({ color: palette.container, metalness: .35, roughness: .74 });
    mesh(new THREE.BoxGeometry(5.2, 2.5, 2.2), material, 0, 1.25, 0);
    const rib = new THREE.MeshStandardMaterial({ color: palette.rib, metalness: .42, roughness: .62 });
    for (let i = -4; i <= 4; i++) mesh(new THREE.BoxGeometry(.045, 2.28, 2.22), rib, i * .53, 1.26, 0);
    mesh(new THREE.BoxGeometry(5.25, .08, 2.25), new THREE.MeshStandardMaterial({ color: '#111817' }), 0, 2.53, 0);
  } else if (type === 'foundry') {
    const shell = new THREE.MeshStandardMaterial({ color: palette.container, metalness: .52, roughness: .68 });
    mesh(new THREE.BoxGeometry(6.5, 3.4, 5), shell, 0, 1.7, 0);
    const chimney = new THREE.MeshStandardMaterial({ color: '#51443c', roughness: .9 });
    mesh(new THREE.CylinderGeometry(.55, .7, 5.3, 10), chimney, random(3) * 1.5, 4.3, 0);
    const glow = new THREE.MeshStandardMaterial({ color: '#dc7942', emissive: '#6e2812', emissiveIntensity: 1.2 });
    mesh(new THREE.BoxGeometry(1.2, .45, .05), glow, 0, 1.8, 2.53);
  } else {
    const pole = new THREE.MeshStandardMaterial({ color: '#303843', metalness: .65, roughness: .45 });
    mesh(new THREE.CylinderGeometry(.075, .11, 5.2, 8), pole, 0, 2.6, 0);
    const glow = new THREE.MeshStandardMaterial({ color: palette.neon, emissive: palette.neon, emissiveIntensity: 2.4, roughness: .28 });
    const lamp = mesh(new THREE.BoxGeometry(.85, .13, .18), glow, 0, 5.08, 0);
    lamp.rotation.z = -.1;
  }
}

export function createTrack3D(THREE, track) {
  if (!THREE || !track?.points || track.points.length < 3) throw new Error('createTrack3D needs Three.js and a closed track with at least three points.');
  const group = new THREE.Group(); group.name = `Track:${track.id}`;
  const points = track.points.map(([x, y]) => new THREE.Vector3(x * SCALE, 0, y * SCALE));
  const curve = new THREE.CatmullRomCurve3(points, true, 'catmullrom', .22);
  const sampleCount = Math.max(160, points.length * 12);
  const path = curve.getSpacedPoints(sampleCount);
  const samples = path.map((point, i) => ({ point, tangent: curve.getTangentAt(i / sampleCount).normalize() }));
  samples.push({ point: path[0].clone(), tangent: curve.getTangentAt(0).normalize() });
  const halfWidth = track.id === 'rain' ? 3.6 : 4.3;
  const palette = {
    asphalt: track.wet ? '#343f42' : track.road || '#343a39',
    shoulder: track.wet ? '#68787b' : '#716c60',
    container: track.decor === 'rain' ? '#3d575a' : track.decor === 'harbor' ? '#785440' : track.decor === 'foundry' ? '#564942' : '#334144',
    rib: '#a99d88', neon: track.id === 'neon' ? '#42d8e9' : '#e5c27b',
    ground: track.decor === 'mountain' ? '#273b35' : track.decor === 'foundry' ? '#292522' : track.decor === 'neon' ? '#1b202e' : '#24302d'
  };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 150), new THREE.MeshStandardMaterial({ color: palette.ground, roughness: 1, metalness: 0 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(64, -.42, 36); ground.receiveShadow = true; group.add(ground);
  const asphaltMat = new THREE.MeshStandardMaterial({ color: palette.asphalt, roughness: track.wet ? .4 : .87, metalness: track.wet ? .19 : .025, side: THREE.DoubleSide });
  const asphalt = new THREE.Mesh(makeRibbon(THREE, samples, halfWidth, .16, .42), asphaltMat);
  asphalt.name = 'asphalt-ribbon'; asphalt.receiveShadow = true; asphalt.castShadow = true; group.add(asphalt);
  const shoulderMat = new THREE.MeshStandardMaterial({ color: palette.shoulder, roughness: .82, side: THREE.DoubleSide });
  const shoulder = new THREE.Mesh(makeRibbon(THREE, samples, halfWidth + .62, .08, .20), shoulderMat);
  shoulder.name = 'outer-shoulder'; shoulder.receiveShadow = true; group.add(shoulder);

  const curbGeometry = new THREE.BoxGeometry(.68, .21, .5);
  const curbMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .68 });
  const curbMesh = new THREE.InstancedMesh(curbGeometry, curbMaterial, Math.ceil(samples.length / 2) * 2);
  const curbDummy = new THREE.Object3D(); let curbCount = 0;
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < samples.length - 1; i += 2) {
      const s = samples[i], n = { x: -s.tangent.z, z: s.tangent.x };
      curbDummy.position.set(s.point.x + n.x * side * (halfWidth - .12), .31, s.point.z + n.z * side * (halfWidth - .12));
      curbDummy.rotation.set(0, -Math.atan2(s.tangent.z, s.tangent.x), 0); curbDummy.updateMatrix();
      curbMesh.setMatrixAt(curbCount, curbDummy.matrix);
      curbMesh.setColorAt(curbCount, new THREE.Color((i >> 1) % 2 ? (track.wet ? '#8b514b' : '#a7483d') : '#c9c4b8'));
      curbCount++;
    }
  }
  curbMesh.count = curbCount; curbMesh.instanceMatrix.needsUpdate = true; if (curbMesh.instanceColor) curbMesh.instanceColor.needsUpdate = true;
  curbMesh.castShadow = true; curbMesh.receiveShadow = true; group.add(curbMesh);

  const line = new THREE.MeshStandardMaterial({ color: track.wet ? '#b7c8c8' : '#d0c8b3', emissive: track.id === 'neon' ? '#24525e' : '#11100b', emissiveIntensity: track.id === 'neon' ? .5 : .05, roughness: .62 });
  const dashGeo = new THREE.BoxGeometry(.85, .035, .13);
  addInstancedRun(THREE, group, samples, 0, 0, dashGeo, line, .19, 3);

  const barrierGeo = new THREE.BoxGeometry(1.55, .72, .24);
  const barrierMat = new THREE.MeshStandardMaterial({ color: track.id === 'neon' ? '#313744' : '#777970', metalness: .52, roughness: .5 });
  for (const side of [-1, 1]) addInstancedRun(THREE, group, samples, side, halfWidth, barrierGeo, barrierMat, .68, 3, 1.45);
  const postMat = new THREE.MeshStandardMaterial({ color: '#c4bda9', metalness: .25, roughness: .72 });
  addInstancedRun(THREE, group, samples, -1, halfWidth, new THREE.BoxGeometry(.12, 1, .12), postMat, .77, 12, 1.3);
  addInstancedRun(THREE, group, samples, 1, halfWidth, new THREE.BoxGeometry(.12, 1, .12), postMat, .77, 12, 1.3);

  const start = samples[0], stripe = new THREE.Group(); stripe.name = 'start-finish'; group.add(stripe);
  stripe.position.set(start.point.x, .2, start.point.z); stripe.rotation.y = Math.PI / 2 - Math.atan2(start.tangent.z, start.tangent.x);
  const stripeMatA = new THREE.MeshStandardMaterial({ color: '#e5e3db', roughness: .8 });
  const stripeMatB = new THREE.MeshStandardMaterial({ color: '#242825', roughness: .8 });
  const stripeCount = 12;
  for (let i = 0; i < stripeCount; i++) {
    const cell = new THREE.Mesh(new THREE.BoxGeometry((halfWidth * 2) / stripeCount, .028, .72), i % 2 ? stripeMatA : stripeMatB);
    cell.position.set(-halfWidth + (i + .5) * (halfWidth * 2 / stripeCount), 0, 0); stripe.add(cell);
  }

  const sceneryType = track.decor || track.id;
  for (let i = 0; i < points.length; i += sceneryType === 'mountain' ? 1 : 2) {
    const p = points[i], next = points[(i + 1) % points.length], prev = points[(i + points.length - 1) % points.length];
    const tangent = new THREE.Vector3(next.x - prev.x, 0, next.z - prev.z).normalize();
    const normal = new THREE.Vector3(-tangent.z, 0, tangent.x);
    for (const side of [-1, 1]) {
      const jitter = Math.sin((i + 4) * 19.7 + side) * 1.5;
      const position = p.clone().addScaledVector(normal, side * (halfWidth + 11 + jitter));
      makeProp(THREE, group, position, sceneryType, palette, i * 2 + side);
    }
  }
  if (track.wet) {
    const puddle = new THREE.MeshStandardMaterial({ color: '#78959a', metalness: .3, roughness: .19, transparent: true, opacity: .46 });
    for (let i = 4; i < samples.length; i += 11) {
      const s = samples[i], n = { x: -s.tangent.z, z: s.tangent.x };
      const patch = new THREE.Mesh(new THREE.CircleGeometry(.65 + (i % 3) * .16, 12), puddle);
      patch.rotation.x = -Math.PI / 2; patch.position.set(s.point.x + n.x * Math.sin(i) * 1.4, .18, s.point.z + n.z * Math.sin(i) * 1.4); patch.scale.set(1.7, .8, 1); group.add(patch);
    }
  }
  if (track.id === 'neon') {
    for (let i = 0; i < samples.length; i += Math.ceil(samples.length / 5)) {
      const s = samples[i];
      const lamp = new THREE.PointLight(i % 40 ? '#48dff2' : '#d453ed', 1.8, 14, 1.8);
      lamp.position.set(s.point.x, 4.8, s.point.z); group.add(lamp);
    }
  }
  return group;
}
