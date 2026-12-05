/* ============================================================
   Hogwarts Quidditch — pixel diorama
   Single-file Three.js scene. Fixed orthographic isometric camera.
   ============================================================ */
(function () {
  'use strict';

  const THREE = window.THREE;
  if (!THREE) return;

  const W = 480;
  const H = 300;
  const BG = 0xf7f4ed;
  const FIELD = { cx: 0, cz: 8, rx: 18.2, rz: 10.4 };
  const STAD = { cx: 0, cz: 8, rx0: 21, rz0: 13.4, tiers: 4, tw: 2.12, tz: 2.04 };
  const HILL = { x: -13.5, z: -22.5, rBase: 10.8, rTop: 8.2, h: 5.2 };

  /* ---------------- utilities ---------------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = mulberry32(0x5eed77);
  const rand = (a, b) => a + (b - a) * rng();
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const TAU = Math.PI * 2;

  const matCache = new Map();
  function mat(color, opts) {
    const o = opts || {};
    const key = color + '|' + JSON.stringify(o);
    if (matCache.has(key)) return matCache.get(key);
    const m = new THREE.MeshStandardMaterial(Object.assign({
      color: color,
      roughness: 0.93,
      metalness: 0.0
    }, o));
    matCache.set(key, m);
    return m;
  }
  function goldMat() {
    return mat(0xefc766, { roughness: 0.42, metalness: 0.18, emissive: 0x8a6318, emissiveIntensity: 0.5 });
  }

  function makeTex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.NearestFilter;
    t.magFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  }

  function addShadow(m, cast, receive) {
    m.castShadow = !!cast;
    m.receiveShadow = !!receive;
    return m;
  }

  const C = {
    cream: 0xeadfc9,
    creamTop: 0xf1e7d4,
    creamLight: 0xf6eedd,
    creamDeep: 0xdfcfae,
    earth: 0xc8b494,
    sand: 0xe9dcbf,
    slate: 0x355250,
    slateDeep: 0x294242,
    slateSoft: 0x496562,
    slatePale: 0x6f8983,
    gold: 0xd6a64a,
    goldDeep: 0xb07c2c,
    goldPale: 0xefd38f,
    stone: 0xd9c9a9,
    stoneLight: 0xe9dcc2,
    stoneDark: 0xbcaa88,
    roof: 0x4d6769,
    roofDark: 0x3c5558,
    roofLight: 0x5e7a79,
    grass: 0x9daf87,
    grassDeep: 0x8b9f78,
    sage: 0xb9c5a6,
    sagePale: 0xd6ddc8,
    pine: 0x4e6a5b,
    pineDeep: 0x405a4e,
    pineLight: 0x647f68,
    trunk: 0x7e654b,
    crimson: 0x8f2b30,
    crimsonDeep: 0x722327,
    gGold: 0xd7a747,
    green: 0x255445,
    greenDeep: 0x1c3f35,
    silver: 0xc8cec5,
    blue: 0x304a6b,
    bronze: 0xa97b45,
    yellow: 0xd9b146,
    ink: 0x2f4547,
    white: 0xfbf8ef
  };

  /* ---------------- renderer / scene / camera ---------------- */
  const canvas = document.getElementById('scene');
  const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(BG, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 118, 235);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 420);
  const VIEW_H = 77;
  function resizeCamera() {
    const aspect = W / H;
    camera.left = (-VIEW_H * aspect) / 2;
    camera.right = (VIEW_H * aspect) / 2;
    camera.top = VIEW_H / 2;
    camera.bottom = -VIEW_H / 2;
    camera.updateProjectionMatrix();
  }
  resizeCamera();
  camera.position.set(64, 66, 64);
  camera.lookAt(0, 7.4, 0.4);

  /* lights */
  const hemi = new THREE.HemisphereLight(0xfff8ec, 0x93a196, 1.45);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff0d4, 3.05);
  sun.position.set(-46, 74, 48);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -58;
  sun.shadow.camera.right = 58;
  sun.shadow.camera.top = 58;
  sun.shadow.camera.bottom = -58;
  sun.shadow.camera.near = 20;
  sun.shadow.camera.far = 220;
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.035;
  sun.target.position.set(0, 2, 0);
  scene.add(sun);
  scene.add(sun.target);

  const fill = new THREE.DirectionalLight(0xd6e4e6, 0.85);
  fill.position.set(52, 34, -44);
  scene.add(fill);

  /* ---------------- pixel post pass ---------------- */
  const sceneRT = new THREE.WebGLRenderTarget(W, H, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: true,
    stencilBuffer: false,
    samples: 0
  });
  sceneRT.texture.colorSpace = THREE.SRGBColorSpace;
  sceneRT.texture.generateMipmaps = false;

  const postScene = new THREE.Scene();
  const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const postMaterial = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: sceneRT.texture },
      uRes: { value: new THREE.Vector2(W, H) }
    },
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = vec4(position.xy, 0.0, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform sampler2D tDiffuse;',
      'uniform vec2 uRes;',
      'varying vec2 vUv;',
      'float bayer2(vec2 a) { a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); }',
      'float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }',
      'vec3 toSRGB(vec3 c) {',
      '  return mix(c * 12.92, 1.055 * pow(c, vec3(0.41666)) - 0.055, step(vec3(0.0031308), c));',
      '}',
      'void main() {',
      '  vec3 lin = texture2D(tDiffuse, vUv).rgb;',
      '  vec3 col = toSRGB(lin);',
      '  float d = (bayer4(gl_FragCoord.xy) - 0.5) * (0.85 / 26.0);',
      '  col = floor(clamp(col + d, 0.0, 1.0) * 26.0 + 0.5) / 26.0;',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n'),
    depthTest: false,
    depthWrite: false
  });
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMaterial));

  /* ============================================================
     BASE / DIORAMA PLINTH
     ============================================================ */
  function roundedRectShape(w, d, r) {
    const s = new THREE.Shape();
    const hw = w / 2, hd = d / 2;
    s.moveTo(-hw + r, -hd);
    s.lineTo(hw - r, -hd);
    s.quadraticCurveTo(hw, -hd, hw, -hd + r);
    s.lineTo(hw, hd - r);
    s.quadraticCurveTo(hw, hd, hw - r, hd);
    s.lineTo(-hw + r, hd);
    s.quadraticCurveTo(-hw, hd, -hw, hd - r);
    s.lineTo(-hw, -hd + r);
    s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    return s;
  }

  function slab(w, d, h, r, color, topY, bevel) {
    const b = bevel === undefined ? 0.28 : bevel;
    const geo = new THREE.ExtrudeGeometry(roundedRectShape(w, d, r), {
      depth: h,
      bevelEnabled: b > 0,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 2,
      curveSegments: 12,
      steps: 1
    });
    geo.rotateX(-Math.PI / 2);
    geo.computeBoundingBox();
    geo.translate(0, topY - geo.boundingBox.max.y, 0);
    const mesh = new THREE.Mesh(geo, mat(color, { roughness: 0.97 }));
    mesh.receiveShadow = true;
    return mesh;
  }

  // soft contact shadow under the whole diorama
  const contactTex = makeTex(128, 128, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, w * 0.1, w / 2, h / 2, w * 0.5);
    grd.addColorStop(0, 'rgba(84, 72, 54, 0.17)');
    grd.addColorStop(0.55, 'rgba(84, 72, 54, 0.07)');
    grd.addColorStop(1, 'rgba(84, 72, 54, 0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
  });
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(128, 112),
    new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, toneMapped: false })
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(2, -4.15, 2);
  contact.renderOrder = -2;
  scene.add(contact);

  scene.add(slab(87.8, 69.8, 1.7, 9.2, C.cream, -2.05, 0.32));
  scene.add(slab(86.6, 68.6, 1.05, 8.9, C.earth, -0.85, 0.26));
  scene.add(slab(86.4, 68.4, 0.85, 8.7, C.creamTop, 0, 0.32));

  // fine engraved rim line on the base top
  const rimLine = new THREE.Mesh(
    new THREE.RingGeometry(1, 1.006, 64),
    new THREE.MeshBasicMaterial({ color: 0xd8c8a9, transparent: true, opacity: 0.75, toneMapped: false })
  );
  rimLine.visible = false;
  scene.add(rimLine);

  /* ============================================================
     PITCH
     ============================================================ */
  const fieldTex = makeTex(220, 128, (g, w, h) => {
    g.fillStyle = '#95a87d';
    g.fillRect(0, 0, w, h);
    // mown stripes
    const stripes = 12;
    for (let i = 0; i < stripes; i++) {
      if (i % 2) continue;
      g.fillStyle = 'rgba(255, 250, 224, 0.1)';
      g.fillRect((i / stripes) * w, 0, w / stripes, h);
    }
    // fine noise of grass pixels
    for (let i = 0; i < 900; i++) {
      const x = Math.floor(rand(0, w));
      const y = Math.floor(rand(0, h));
      g.fillStyle = rng() > 0.5 ? 'rgba(255,251,225,0.10)' : 'rgba(42,66,48,0.09)';
      g.fillRect(x, y, 1, 1);
    }
    g.save();
    g.strokeStyle = '#f8efd9';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(w / 2, h / 2, w * 0.475, h * 0.455, 0, 0, TAU);
    g.stroke();
    g.lineWidth = 1;
    g.strokeStyle = 'rgba(242,232,207,0.65)';
    g.beginPath();
    g.ellipse(w / 2, h / 2, w * 0.45, h * 0.425, 0, 0, TAU);
    g.stroke();
    // halfway line
    g.strokeStyle = 'rgba(242,232,207,0.72)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(w / 2, h * 0.08);
    g.lineTo(w / 2, h * 0.92);
    g.stroke();
    // center circle
    g.beginPath();
    g.arc(w / 2, h / 2, w * 0.115, 0, TAU);
    g.stroke();
    g.fillStyle = 'rgba(242,232,207,0.85)';
    g.fillRect(w / 2 - 2, h / 2 - 2, 4, 4);
    // goal areas
    g.lineWidth = 2;
    g.strokeStyle = 'rgba(242,232,207,0.66)';
    g.beginPath();
    g.ellipse(w * 0.09, h / 2, w * 0.085, h * 0.24, 0, -Math.PI / 2, Math.PI / 2);
    g.stroke();
    g.beginPath();
    g.ellipse(w * 0.91, h / 2, w * 0.085, h * 0.24, 0, Math.PI / 2, Math.PI * 1.5);
    g.stroke();
    g.restore();
  });

  const apron = new THREE.Mesh(
    new THREE.CircleGeometry(1, 72),
    mat(C.sand, { roughness: 0.98 })
  );
  apron.rotation.x = -Math.PI / 2;
  apron.scale.set(20.3, 12.4, 1);
  apron.position.set(FIELD.cx, 0.035, FIELD.cz);
  apron.receiveShadow = true;
  scene.add(apron);

  const field = new THREE.Mesh(
    new THREE.CircleGeometry(1, 72),
    new THREE.MeshStandardMaterial({ map: fieldTex, roughness: 0.93, metalness: 0 })
  );
  field.rotation.x = -Math.PI / 2;
  field.scale.set(FIELD.rx, FIELD.rz, 1);
  field.position.set(FIELD.cx, 0.075, FIELD.cz);
  field.receiveShadow = true;
  scene.add(field);

  /* ellipse ring solids, used for stands, curbs, trims */
  function ellipseRing(rInX, rInZ, rOutX, rOutZ, height, color, opts) {
    const o = opts || {};
    const shape = new THREE.Shape();
    shape.absellipse(0, 0, rOutX, rOutZ, 0, TAU, false, 0);
    const hole = new THREE.Path();
    hole.absellipse(0, 0, rInX, rInZ, 0, TAU, true, 0);
    shape.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: false,
      curveSegments: o.segs || 64,
      steps: 1
    });
    geo.rotateX(-Math.PI / 2);
    geo.computeBoundingBox();
    geo.translate(0, (o.topY === undefined ? height : o.topY) - geo.boundingBox.max.y, 0);
    const mesh = new THREE.Mesh(geo, mat(color, { roughness: 0.96 }));
    mesh.castShadow = o.cast !== false;
    mesh.receiveShadow = true;
    return mesh;
  }

  // pitch curb
  const curb = ellipseRing(18.4, 10.6, 19.05, 11.2, 0.22, C.creamLight, { topY: 0.24, cast: false });
  curb.position.set(FIELD.cx, 0, FIELD.cz);
  scene.add(curb);

  /* ============================================================
     GOLDEN HOOPS
     ============================================================ */
  const hoops = [];
  function buildGoal(side) {
    const gx = side * 17.1;
    const group = new THREE.Group();
    group.position.set(gx, 0, FIELD.cz);

    const specs = [
      { z: -3.9, poleH: 6.2, R: 1.44, tube: 0.2 },
      { z: 0, poleH: 8.3, R: 1.74, tube: 0.23 },
      { z: 3.9, poleH: 6.2, R: 1.44, tube: 0.2 }
    ];
    const gold = goldMat();
    specs.forEach((s) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, s.poleH, 7), gold);
      pole.position.set(0, s.poleH / 2, s.z);
      addShadow(pole, true, true);
      group.add(pole);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(s.R, s.tube, 6, 22), gold);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(0, s.poleH + s.R, s.z);
      addShadow(ring, true, true);
      group.add(ring);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 5), gold);
      cap.position.set(0, s.poleH + s.R * 2 + 0.06, s.z);
      group.add(cap);

      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.55, 0.24, 8), mat(C.goldDeep, { roughness: 0.5, metalness: 0.45 }));
      foot.position.set(0, 0.12, s.z);
      foot.receiveShadow = true;
      group.add(foot);

      hoops.push(ring);
    });

    // little sandy kick-up at the goal mouth
    const sand = new THREE.Mesh(new THREE.CircleGeometry(1, 26), mat(C.sand, { roughness: 1 }));
    sand.rotation.x = -Math.PI / 2;
    sand.scale.set(1.9, 4.4, 1);
    sand.position.set(0, 0.082, 0);
    sand.receiveShadow = true;
    group.add(sand);

    scene.add(group);
  }
  buildGoal(1);
  buildGoal(-1);

  /* ============================================================
     STADIUM STANDS
     ============================================================ */
  const stands = new THREE.Group();
  stands.position.set(STAD.cx, 0, STAD.cz);
  scene.add(stands);

  const tierTops = [];
  for (let k = 0; k < STAD.tiers; k++) {
    const xIn = STAD.rx0 + k * STAD.tw;
    const zIn = STAD.rz0 + k * STAD.tz;
    const xOut = xIn + STAD.tw;
    const zOut = zIn + STAD.tz;
    const yTop = 1.04 + k * 1.04;
    tierTops.push(yTop);

    const tier = ellipseRing(xIn, zIn, xOut, zOut, yTop, (k % 2 === 0) ? C.slate : C.slateDeep, { topY: yTop });
    stands.add(tier);

    // pale stone tread over the whole step
    const tread = ellipseRing(xIn + 0.02, zIn + 0.02, xOut - 0.02, zOut - 0.02, 0.06, C.creamTop, { topY: yTop + 0.06, cast: false });
    stands.add(tread);
  }

  const outerX = STAD.rx0 + STAD.tiers * STAD.tw;
  const outerZ = STAD.rz0 + STAD.tiers * STAD.tz;

  // inner barrier around the pitch
  const barrier = ellipseRing(20.25, 12.8, 20.9, 13.45, 1.35, C.slateSoft, { topY: 1.35 });
  stands.add(barrier);
  const barrierCap = ellipseRing(20.15, 12.7, 21.0, 13.55, 0.16, C.creamLight, { topY: 1.51, cast: false });
  stands.add(barrierCap);

  // cream outer facade with slate pilasters
  const facade = ellipseRing(outerX - 0.08, outerZ - 0.08, outerX + 0.62, outerZ + 0.58, 4.22, C.cream, { topY: 4.22 });
  stands.add(facade);

  // cornice around the top of the outer wall
  const cornice = ellipseRing(outerX + 0.02, outerZ + 0.02, outerX + 0.84, outerZ + 0.78, 0.34, C.creamLight, { topY: 4.56 });
  stands.add(cornice);

  // stone pilasters on the outer facade
  const pilasterGeo = new THREE.BoxGeometry(0.3, 4.05, 0.3);
  const pilasterCount = 26;
  const pilasters = new THREE.InstancedMesh(pilasterGeo, mat(C.slateSoft, { roughness: 0.95 }), pilasterCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < pilasterCount; i++) {
    const a = (i / pilasterCount) * TAU;
    const nx = Math.cos(a) / outerX;
    const nz = Math.sin(a) / outerZ;
    const inv = 1 / Math.hypot(nx, nz);
    const x = Math.cos(a) * outerX + (nx * inv) * 0.72;
    const z = Math.sin(a) * outerZ + (nz * inv) * 0.72;
    dummy.position.set(x, 2.02, z);
    dummy.rotation.set(0, Math.atan2(nx, nz), 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pilasters.setMatrixAt(i, dummy.matrix);
  }
  pilasters.castShadow = false;
  pilasters.receiveShadow = true;
  stands.add(pilasters);

  /* ---------------- crowd ---------------- */
  const houseQuadrant = [C.crimson, C.yellow, C.green, C.blue];
  const bodyPalette = [0x8a5b52, 0x5f746f, 0x9d8963, 0x6c7d66, 0xa8906a, 0x6b7283, 0xb8a88a, 0x7c6553, 0x9c403f, 0x37604f, 0x405272, 0xb89550];
  const skinPalette = [0xe8c6a3, 0xd7ae86, 0xc2906a, 0x9e7052, 0xf2d7b9, 0x845940];

  const crowd = [];
  for (let k = 0; k < STAD.tiers; k++) {
    const xIn = STAD.rx0 + k * STAD.tw;
    const zIn = STAD.rz0 + k * STAD.tz;
    for (let row = 0; row < 2; row++) {
      const rx = xIn + (row + 0.5) * STAD.tw * 0.5;
      const rz = zIn + (row + 0.5) * STAD.tz * 0.5;
      const perimeter = Math.PI * (3 * (rx + rz) - Math.sqrt((3 * rx + rz) * (rx + 3 * rz)));
      const count = Math.floor(perimeter / 0.47);
      for (let i = 0; i < count; i++) {
        if (rng() < 0.05) continue;
        const a = (i / count) * TAU + rand(-0.012, 0.012);
        const jr = rand(-0.16, 0.16);
        const px = Math.cos(a) * (rx + jr);
        const pz = Math.sin(a) * (rz + jr);
        let q = Math.floor(((a + TAU) % TAU) / (Math.PI / 2));
        q = (q + 2) % 4; // rotate so the house sections sit nicely
        const house = houseQuadrant[q];
        let color = pick(bodyPalette);
        if (rng() < 0.55) {
          if (rng() < 0.2) color = pick([0xa9a691, 0x8b958c, 0xc0b69f]);
          else color = house;
        }
        crowd.push({
          x: px,
          y: tierTops[k] + 0.3 + rand(0, 0.03),
          z: pz,
          rot: rand(0, TAU),
          color: color,
          skin: pick(skinPalette),
          scale: rand(0.86, 1.08),
          house: house
        });
      }
    }
  }

  const crowdBody = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.4, 0.5, 0.34),
    mat(0xffffff, { roughness: 0.98, vertexColors: false }),
    crowd.length
  );
  const crowdHeads = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.155, 6, 4),
    mat(0xffffff, { roughness: 0.9 }),
    crowd.length
  );
  const colorTmp = new THREE.Color();
  crowd.forEach((p, i) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(0, p.rot, 0);
    dummy.scale.setScalar(p.scale);
    dummy.updateMatrix();
    crowdBody.setMatrixAt(i, dummy.matrix);
    crowdBody.setColorAt(i, colorTmp.setHex(p.color));
    dummy.position.y = p.y + 0.4;
    dummy.rotation.set(0, p.rot, 0);
    dummy.updateMatrix();
    crowdHeads.setMatrixAt(i, dummy.matrix);
    crowdHeads.setColorAt(i, colorTmp.setHex(p.skin));
  });
  crowdBody.instanceMatrix.needsUpdate = true;
  crowdHeads.instanceMatrix.needsUpdate = true;
  if (crowdBody.instanceColor) crowdBody.instanceColor.needsUpdate = true;
  if (crowdHeads.instanceColor) crowdHeads.instanceColor.needsUpdate = true;
  crowdBody.castShadow = false;
  crowdHeads.castShadow = false;
  crowdBody.receiveShadow = true;
  crowdHeads.receiveShadow = true;
  stands.add(crowdBody);
  stands.add(crowdHeads);

  // tiny pennants held above the crowd
  const flagSpots = [];
  for (let i = 0; i < 34; i++) flagSpots.push(crowd[Math.floor(rng() * crowd.length)]);
  const poleGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.72, 4);
  poleGeo.translate(0, 0.36, 0);
  const pennantGeo = new THREE.PlaneGeometry(0.42, 0.2);
  pennantGeo.translate(0.21, 0.62, 0);
  const crowdPoles = new THREE.InstancedMesh(poleGeo, mat(0x8d7a5e), flagSpots.length);
  const crowdFlags = new THREE.InstancedMesh(
    pennantGeo,
    new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide }),
    flagSpots.length
  );
  flagSpots.forEach((p, i) => {
    dummy.position.set(p.x, p.y + 0.2, p.z);
    dummy.rotation.set(0, p.rot, 0);
    dummy.scale.setScalar(p.scale);
    dummy.updateMatrix();
    crowdPoles.setMatrixAt(i, dummy.matrix);
    dummy.rotation.set(0, p.rot + 0.4, 0);
    dummy.updateMatrix();
    crowdFlags.setMatrixAt(i, dummy.matrix);
    crowdFlags.setColorAt(i, colorTmp.setHex(p.house));
  });
  crowdPoles.castShadow = false;
  crowdFlags.castShadow = false;
  stands.add(crowdPoles);
  stands.add(crowdFlags);

  /* ---------------- corner towers ---------------- */
  const cloths = [];
  const towers = [];
  const towerAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
  towerAngles.forEach((a, i) => {
    const px = Math.cos(a) * (outerX + 0.9);
    const pz = Math.sin(a) * (outerZ + 0.9);
    const g = new THREE.Group();
    g.position.set(px, 0, pz);
    g.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.85, 1.0, 9), mat(C.stone, { flatShading: true }));
    base.position.y = 0.5;
    addShadow(base, true, true);
    g.add(base);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.45, 7.6, 9), mat(C.stoneLight, { flatShading: true }));
    shaft.position.y = 4.8;
    addShadow(shaft, true, true);
    g.add(shaft);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.36, 0.35, 9), mat(C.stoneDark, { flatShading: true }));
    band.position.y = 7.3;
    g.add(band);

    const parapet = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.36, 0.5, 9), mat(C.creamLight, { flatShading: true }));
    parapet.position.y = 8.8;
    addShadow(parapet, true, true);
    g.add(parapet);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.9, 9), mat(C.roof, { flatShading: true }));
    roof.position.y = 10.5;
    addShadow(roof, true, true);
    g.add(roof);

    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 4), goldMat());
    finial.position.y = 12.3;
    g.add(finial);

    // tiny windows
    for (let wI = 0; wI < 3; wI++) {
      const wg = new THREE.Mesh(
        new THREE.PlaneGeometry(0.32, 0.62),
        new THREE.MeshBasicMaterial({ color: (rng() < 0.5) ? 0xf2d093 : 0x324542, toneMapped: true })
      );
      const wa = (wI / 3) * TAU + 0.4;
      wg.position.set(Math.sin(wa) * 1.32, 3.6 + wI * 1.5, Math.cos(wa) * 1.32);
      wg.rotation.y = wa;
      g.add(wg);
    }

    // pennant mast + house flag (added after crest textures are built)

    towers.push(g);
    stands.add(g);
  });

  /* ---------------- animated cloth helpers ---------------- */
  function makeCloth(tex, w, h, segX, segY, color, opts) {
    const o = opts || {};
    const geo = new THREE.PlaneGeometry(w, h, segX, segY);
    const streamer = !!o.streamer;
    if (streamer) {
      geo.translate(w / 2, -h / 2, 0);
    } else if (o.horizontal) {
      geo.translate(w / 2, 0, 0);
    } else {
      geo.translate(0, -h / 2, 0);
    }
    const material = new THREE.MeshStandardMaterial({
      map: tex || null,
      color: tex ? 0xffffff : color,
      emissive: tex ? 0xffffff : color,
      emissiveMap: tex || null,
      emissiveIntensity: tex ? 0.3 : 0.18,
      side: THREE.DoubleSide,
      roughness: 0.94,
      metalness: 0
    });
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const base = Float32Array.from(geo.attributes.position.array);
    cloths.push({
      mesh: mesh,
      base: base,
      w: w,
      h: h,
      phase: rand(0, TAU),
      amp: o.amp === undefined ? 0.1 : o.amp,
      speed: o.speed === undefined ? 2.3 : o.speed,
      horizontal: !!o.horizontal,
      streamer: streamer
    });
    return mesh;
  }
  function updateCloths(t) {
    for (let i = 0; i < cloths.length; i++) {
      const c = cloths[i];
      const attr = c.mesh.geometry.attributes.position;
      const arr = attr.array;
      const base = c.base;
      for (let v = 0; v < arr.length; v += 3) {
        const bx = base[v];
        const by = base[v + 1];
        if (c.streamer) {
          const k = clamp(bx / c.w, 0, 1);
          arr[v] = bx;
          arr[v + 1] = by + Math.sin(t * c.speed * 0.8 + c.phase + k * 3.5) * c.amp * 0.55 * k;
          arr[v + 2] = Math.sin(t * c.speed + c.phase + k * 5.2) * c.amp * k +
            Math.sin(t * c.speed * 1.7 + c.phase + by * 2.2) * c.amp * 0.25 * k;
          continue;
        }
        const k = c.horizontal ? (bx / c.w + 0.5) : (-by / c.h);
        let dz;
        if (c.horizontal) {
          dz = Math.sin(t * c.speed + c.phase + k * 5.2) * c.amp * k;
          arr[v + 1] = by + Math.sin(t * c.speed * 0.7 + c.phase + k * 3.4) * c.amp * 0.5 * k;
        } else {
          dz = Math.sin(t * c.speed + c.phase + k * 4.4 + bx * 0.9) * c.amp * (0.25 + 0.75 * k);
          arr[v] = bx + Math.sin(t * c.speed * 0.62 + c.phase + k * 2.6) * c.amp * 0.55 * k;
        }
        arr[v + 2] = dz;
      }
      attr.needsUpdate = true;
      c.mesh.geometry.computeVertexNormals();
    }
  }

  /* ---------------- house banners on the facade ---------------- */
  function crestTexture(bgHex, trimHex, motif) {
    const bg = '#' + bgHex.toString(16).padStart(6, '0');
    const trim = '#' + trimHex.toString(16).padStart(6, '0');
    return makeTex(44, 56, (g, w, h) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      // border
      g.fillStyle = trim;
      g.fillRect(0, 0, w, 3);
      g.fillRect(0, h - 3, w, 3);
      g.fillRect(0, 0, 3, h);
      g.fillRect(w - 3, 0, 3, h);
      g.globalAlpha = 0.85;
      g.fillRect(4, 4, w - 8, 1);
      g.fillRect(4, h - 5, w - 8, 1);
      g.globalAlpha = 1;
      // central shield
      g.save();
      g.translate(w / 2, h * 0.46);
      g.beginPath();
      g.moveTo(-10, -12);
      g.lineTo(10, -12);
      g.lineTo(10, 2);
      g.quadraticCurveTo(10, 10, 0, 14);
      g.quadraticCurveTo(-10, 10, -10, 2);
      g.closePath();
      g.fillStyle = 'rgba(18, 22, 20, 0.18)';
      g.fill();
      g.strokeStyle = trim;
      g.lineWidth = 1.6;
      g.stroke();
      g.beginPath();
      g.moveTo(-8, -9);
      g.lineTo(8, -9);
      g.strokeStyle = trim;
      g.globalAlpha = 0.55;
      g.stroke();
      g.globalAlpha = 1;
      motif(g, trim);
      g.restore();
      // bottom band
      g.fillStyle = trim;
      g.globalAlpha = 0.9;
      g.fillRect(6, h - 11, w - 12, 2);
      g.globalAlpha = 1;
    });
  }

  function lionMotif(g, trim) {
    g.fillStyle = trim;
    g.beginPath();
    g.arc(0, 1, 4.6, 0, TAU);
    g.fill();
    g.beginPath();
    g.moveTo(-4.4, -2.5);
    g.lineTo(-6.6, -5.4);
    g.lineTo(-2.6, -4.1);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(4.4, -2.5);
    g.lineTo(6.6, -5.4);
    g.lineTo(2.6, -4.1);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(50, 28, 20, 0.75)';
    g.fillRect(-2.1, -0.6, 1.2, 1.2);
    g.fillRect(1.0, -0.6, 1.2, 1.2);
    g.fillRect(-0.7, 2.2, 1.5, 0.9);
  }
  function serpentMotif(g) {
    g.strokeStyle = '#cdd3cc';
    g.lineWidth = 2.3;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-4.5, 8);
    g.bezierCurveTo(5, 6, -6, 1, 3.5, -2);
    g.bezierCurveTo(8, -3.4, 5.5, -7.5, 0, -8);
    g.stroke();
    g.fillStyle = '#cdd3cc';
    g.beginPath();
    g.moveTo(0.5, -8.6);
    g.lineTo(4.6, -9.4);
    g.lineTo(2.0, -5.8);
    g.closePath();
    g.fill();
  }
  function eagleMotif(g, trim) {
    g.fillStyle = trim;
    g.beginPath();
    g.moveTo(0, -6);
    g.lineTo(-10, -1);
    g.lineTo(-3, 1.5);
    g.lineTo(0, 3);
    g.lineTo(3, 1.5);
    g.lineTo(10, -1);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(35, 26, 16, 0.7)';
    g.beginPath();
    g.moveTo(0, -2.6);
    g.lineTo(-1.2, 4.2);
    g.lineTo(1.2, 4.2);
    g.closePath();
    g.fill();
  }
  function badgerMotif(g, trim) {
    g.fillStyle = trim;
    g.beginPath();
    g.moveTo(-5.4, -5);
    g.lineTo(5.4, -5);
    g.lineTo(3.2, 5);
    g.lineTo(-3.2, 5);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(240, 232, 210, 0.9)';
    g.fillRect(-0.9, -5, 1.8, 10);
    g.fillStyle = 'rgba(24, 24, 22, 0.75)';
    g.fillRect(-3.2, -1.4, 1.2, 1.2);
    g.fillRect(2.0, -1.4, 1.2, 1.2);
  }

  // tiny, high-contrast flags for the corner masts (readable at ~12px wide)
  function smallFlagTex(bgHex, trimHex, glyph) {
    const bg = '#' + bgHex.toString(16).padStart(6, '0');
    const trim = '#' + trimHex.toString(16).padStart(6, '0');
    return makeTex(16, 8, (g, w, h) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.fillStyle = trim;
      g.fillRect(0, 0, w, 1);
      g.fillRect(0, h - 1, w, 1);
      g.fillRect(0, 0, 1, h);
      g.fillRect(w - 1, 0, 1, h);
      glyph(g, trim);
      g.fillStyle = trim;
      g.fillRect(w - 3, 0, 1, h);
    });
  }
  const cornerFlagTex = [
    smallFlagTex(0xba3a41, 0xf2cf78, (g, c) => {
      g.fillStyle = c;
      g.fillRect(5, 3, 2, 2);
      g.fillRect(4, 4, 4, 2);
      g.fillRect(3, 3, 1, 1);
      g.fillRect(8, 3, 1, 1);
    }),
    smallFlagTex(0x2c7059, 0xe2e7df, (g, c) => {
      g.fillStyle = c;
      g.fillRect(4, 2, 4, 1);
      g.fillRect(7, 3, 3, 1);
      g.fillRect(5, 4, 3, 1);
      g.fillRect(3, 5, 4, 1);
    }),
    smallFlagTex(0x3b6090, 0xd6aa68, (g, c) => {
      g.fillStyle = c;
      g.fillRect(7, 2, 2, 4);
      g.fillRect(5, 3, 2, 1);
      g.fillRect(9, 3, 2, 1);
      g.fillRect(4, 4, 1, 1);
      g.fillRect(11, 4, 1, 1);
    }),
    smallFlagTex(0xdfb247, 0x2f2b25, (g, c) => {
      g.fillStyle = c;
      g.fillRect(6, 2, 4, 4);
      g.fillStyle = 'rgba(240, 232, 210, 0.85)';
      g.fillRect(7, 3, 2, 2);
    })
  ];

  const houseBanners = [
    { tex: crestTexture(C.crimson, C.gGold, lionMotif), angle: 0.66 },
    { tex: crestTexture(C.green, C.silver, (g) => serpentMotif(g)), angle: 1.2 },
    { tex: crestTexture(C.blue, C.bronze, eagleMotif), angle: 0.13 },
    { tex: crestTexture(C.yellow, 0x2c2c28, badgerMotif), angle: 2.0 }
  ];
  houseBanners.forEach((b) => {
    const a = b.angle;
    const nx = Math.cos(a) / outerX;
    const nz = Math.sin(a) / outerZ;
    const inv = 1 / Math.hypot(nx, nz);
    const px = Math.cos(a) * outerX + (nx * inv) * 0.75;
    const pz = Math.sin(a) * outerZ + (nz * inv) * 0.75;
    const g = new THREE.Group();
    g.position.set(px, 0, pz);
    g.rotation.y = Math.atan2(nx, nz);
    // crossbar
    const barGeo = new THREE.CylinderGeometry(0.058, 0.058, 3.35, 6);
    barGeo.rotateZ(Math.PI / 2);
    const bar = new THREE.Mesh(barGeo, mat(0x8b6c46));
    bar.position.set(0, 4.48, 0.1);
    bar.castShadow = true;
    g.add(bar);
    const finL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 5, 4), goldMat());
    finL.position.set(-1.68, 4.48, 0.1);
    const finR = finL.clone();
    finR.position.x = 1.68;
    g.add(finL, finR);
    // cloth
    const banner = makeCloth(b.tex, 2.95, 2.9, 4, 7, 0xffffff, { amp: 0.075, speed: 1.7 });
    banner.position.set(0, 4.4, 0.12);
    g.add(banner);
    stands.add(g);
  });

  // tall house flag masts above the corner towers
  towers.forEach((g, i) => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 2.0, 5), mat(0x6f5637));
    mast.position.y = 13.1;
    mast.castShadow = true;
    g.add(mast);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.18, 5, 4), goldMat());
    ball.position.y = 14.15;
    g.add(ball);
    const flag = makeCloth(cornerFlagTex[i], 3.1, 1.6, 5, 3, 0xffffff, { streamer: true, amp: 0.22, speed: 2.1 });
    flag.position.set(0.05, 14.05, 0.04);
    g.add(flag);
  });

  // subtle warm lamp posts around the rim
  const lampPostGeo = new THREE.CylinderGeometry(0.035, 0.05, 2.2, 4);
  lampPostGeo.translate(0, 1.1, 0);
  const lampSpots = [0.9, 1.66, 2.42, 3.18, 3.94, 4.7, 5.46];
  lampSpots.forEach((a) => {
    const px = Math.cos(a) * (outerX + 0.5);
    const pz = Math.sin(a) * (outerZ + 0.5);
    const post = new THREE.Mesh(lampPostGeo, mat(C.slateDeep));
    post.position.set(px, 4.5, pz);
    stands.add(post);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 5, 4), new THREE.MeshBasicMaterial({ color: 0xffd894 }));
    bulb.position.set(px, 6.8, pz);
    stands.add(bulb);
  });

  /* ============================================================
     LANDSCAPE — hills, castle, forest, mountains
     ============================================================ */
  function mergeGeos(list) {
    let total = 0;
    const parts = list.map((g) => {
      const ng = g.index ? g.toNonIndexed() : g;
      total += ng.attributes.position.count;
      return ng;
    });
    const pos = new Float32Array(total * 3);
    const nor = new Float32Array(total * 3);
    let off = 0;
    parts.forEach((g) => {
      pos.set(g.attributes.position.array, off);
      nor.set(g.attributes.normal.array, off);
      off += g.attributes.position.array.length;
    });
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    return out;
  }

  // castle hill, plateau on top
  const hillGeo = new THREE.CylinderGeometry(HILL.rTop, HILL.rBase, HILL.h, 11, 1);
  const hill = new THREE.Mesh(hillGeo, mat(C.sage, { flatShading: true, roughness: 0.98 }));
  hill.position.set(HILL.x, HILL.h / 2, HILL.z);
  hill.rotation.y = 0.18;
  hill.receiveShadow = true;
  hill.castShadow = true;
  scene.add(hill);

  // skirt of the hill
  const hillSkirt = new THREE.Mesh(new THREE.CylinderGeometry(HILL.rBase + 1.4, HILL.rBase + 2.6, 0.7, 12), mat(0xcdd6bf, { flatShading: true }));
  hillSkirt.position.set(HILL.x, 0.35, HILL.z);
  hillSkirt.receiveShadow = true;
  scene.add(hillSkirt);

  function hillY(x, z) {
    const d = Math.hypot(x - HILL.x, z - HILL.z);
    if (d <= HILL.rTop) return HILL.h;
    if (d >= HILL.rBase) return 0;
    return HILL.h * (HILL.rBase - d) / (HILL.rBase - HILL.rTop);
  }

  const mounds = [
    { x: 9, z: -25.5, rB: 8.2, rT: 5.4, h: 2.5 },
    { x: 25, z: -25.5, rB: 9.0, rT: 6.0, h: 3.0 },
    { x: 36, z: -19.5, rB: 6.2, rT: 4.0, h: 1.8 },
    { x: -31, z: -18, rB: 6.4, rT: 4.2, h: 1.5 }
  ];
  mounds.forEach((m) => {
    const g = new THREE.Mesh(new THREE.CylinderGeometry(m.rT, m.rB, m.h, 9, 1), mat(C.sagePale, { flatShading: true }));
    g.position.set(m.x, m.h / 2, m.z);
    g.rotation.y = rand(0, TAU);
    g.receiveShadow = true;
    scene.add(g);
  });
  function terrainY(x, z) {
    let y = hillY(x, z);
    for (let i = 0; i < mounds.length; i++) {
      const m = mounds[i];
      const d = Math.hypot(x - m.x, z - m.z);
      if (d < m.rB) {
        const yy = d <= m.rT ? m.h : m.h * (m.rB - d) / (m.rB - m.rT);
        if (yy > y) y = yy;
      }
    }
    return y;
  }

  /* ---------------- Hogwarts castle ---------------- */
  const castle = new THREE.Group();
  castle.position.set(HILL.x, HILL.h + 0.12, HILL.z);
  castle.rotation.y = 0.26;
  castle.scale.setScalar(0.93);
  scene.add(castle);

  // stone terrace on the hilltop
  const terrace = new THREE.Mesh(new THREE.CylinderGeometry(8.9, 8.4, 0.8, 12), mat(C.stoneDark, { flatShading: true }));
  terrace.position.set(HILL.x, HILL.h - 0.15, HILL.z);
  terrace.rotation.y = 0.26;
  terrace.receiveShadow = true;
  terrace.castShadow = true;
  scene.add(terrace);

  const castleWinWarm = new THREE.MeshBasicMaterial({ color: 0xffd88e, toneMapped: false });
  const castleWinCool = new THREE.MeshBasicMaterial({ color: 0x365052 });
  const winGeo = new THREE.PlaneGeometry(0.34, 0.62);

  function addWindowsToTower(g, r, bodyH) {
    const rows = Math.max(2, Math.floor(bodyH / 2.7));
    const angles = [0.14, 0.5, 0.88, 1.24, 1.52];
    for (let row = 0; row < rows; row++) {
      for (let aI = 0; aI < angles.length; aI++) {
        if (rng() < 0.22) continue;
        const a = angles[aI] + (row % 2 ? 0.02 : 0) + 0.2;
        const w = new THREE.Mesh(winGeo, rng() < 0.7 ? castleWinWarm : castleWinCool);
        const y = 1.3 + row * 2.05;
        if (y > bodyH - 1.2) continue;
        w.position.set(Math.sin(a) * (r + 0.025), y, Math.cos(a) * (r + 0.025));
        w.rotation.y = a;
        g.add(w);
      }
    }
  }

  function castleTower(x, z, r, bodyH, roofH, opts) {
    const o = opts || {};
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.93, r, bodyH, 10, 1), mat(o.color || C.stoneLight, { flatShading: true, roughness: 0.95 }));
    body.position.y = bodyH / 2;
    addShadow(body, true, true);
    g.add(body);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.97, r * 0.97, 0.28, 10), mat(C.stoneDark, { flatShading: true }));
    band.position.y = bodyH * 0.55;
    g.add(band);

    const parapet = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.1, r * 0.96, 0.5, 10), mat(C.creamLight, { flatShading: true }));
    parapet.position.y = bodyH - 0.2;
    g.add(parapet);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.28, roofH, 10), mat(o.roof || C.roof, { flatShading: true, roughness: 0.9 }));
    roof.position.y = bodyH + roofH / 2 - 0.05;
    addShadow(roof, true, true);
    g.add(roof);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.15, 4), goldMat());
    spire.position.y = bodyH + roofH + 0.42;
    g.add(spire);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 5, 4), goldMat());
    finial.position.y = bodyH + roofH + 0.06;
    g.add(finial);

    addWindowsToTower(g, r * 0.94, bodyH);
    castle.add(g);
    return g;
  }

  function wallBetween(x1, z1, x2, z2, h, thick, color) {
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const g = new THREE.Group();
    g.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
    g.rotation.y = Math.atan2(dx, dz) + Math.PI / 2;
    const w = new THREE.Mesh(new THREE.BoxGeometry(len, h, thick), mat(color || C.stone, { flatShading: true }));
    w.position.y = h / 2;
    addShadow(w, true, true);
    g.add(w);
    // crenellations
    const n = Math.max(3, Math.floor(len / 0.85));
    const merlon = new THREE.BoxGeometry(0.28, 0.34, thick * 1.12);
    const im = new THREE.InstancedMesh(merlon, mat(C.stoneLight, { flatShading: true }), n);
    for (let i = 0; i < n; i++) {
      dummy.position.set(-len / 2 + (i + 0.5) * (len / n), h + 0.15, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    }
    im.castShadow = true;
    g.add(im);
    castle.add(g);
    return g;
  }

  function gableRoof(w, d, h) {
    const shape = new THREE.Shape();
    shape.moveTo(-d / 2, 0);
    shape.lineTo(d / 2, 0);
    shape.lineTo(0, h);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false, steps: 1 });
    geo.translate(0, 0, -w / 2);
    geo.rotateY(Math.PI / 2);
    return geo;
  }

  // great hall with gable roof
  (function greatHall() {
    const hall = new THREE.Group();
    hall.position.set(2.9, 0, 2.4);
    const body = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.1, 3.2), mat(C.stoneLight, { flatShading: true }));
    body.position.y = 1.55;
    addShadow(body, true, true);
    hall.add(body);
    const roof = new THREE.Mesh(gableRoof(5.7, 3.7, 2.2), mat(0x33484a, { flatShading: true }));
    roof.position.y = 3.1;
    addShadow(roof, true, true);
    hall.add(roof);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.2, 0.24), mat(C.roofDark, { flatShading: true }));
    ridge.position.y = 5.28;
    hall.add(ridge);
    // tall windows on the visible face
    for (let i = 0; i < 4; i++) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 1.05), (i % 2) ? castleWinCool : castleWinWarm);
      w.position.set(-1.7 + i * 1.15, 1.62, 1.62);
      hall.add(w);
    }
    // chimneys
    for (let i = 0; i < 2; i++) {
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.2, 0.38), mat(C.stone, { flatShading: true }));
      ch.position.set(-1.5 + i * 3.3, 4.1, -0.5);
      addShadow(ch, true, true);
      hall.add(ch);
    }
    castle.add(hall);
  })();

  // main towers
  const keep = castleTower(-0.4, -1.4, 2.55, 11.6, 5.0, { color: C.stone });
  castleTower(-5.2, 0.8, 1.65, 8.4, 3.6);
  castleTower(-4.3, -3.7, 1.45, 10.8, 4.2, { roof: C.roofDark });
  castleTower(3.9, -3.9, 1.75, 9.2, 4.0);
  castleTower(6.3, 0.4, 1.5, 7.6, 3.2, { roof: C.roofDark });
  const spireTower = castleTower(1.9, -5.5, 1.12, 12.4, 4.8, { color: C.stoneLight, roof: C.roof });
  castleTower(-6.8, -1.5, 1.0, 6.5, 2.8, { roof: C.roofDark });
  castleTower(7.5, 3.5, 0.98, 5.9, 2.5, { color: C.stone });

  // curtain walls
  wallBetween(-5.2, 0.8, -4.3, -3.7, 4.1, 0.7);
  wallBetween(-4.3, -3.7, 1.9, -5.5, 4.1, 0.7, C.stone);
  wallBetween(1.9, -5.5, 3.9, -3.9, 4.1, 0.7);
  wallBetween(3.9, -3.9, 6.3, 0.4, 4.1, 0.7, C.stone);
  wallBetween(-6.8, -1.5, -5.2, 0.8, 3.2, 0.6, C.stoneLight);
  wallBetween(-4.3, -3.7, -6.8, -1.5, 3.2, 0.6);
  wallBetween(6.3, 0.4, 7.5, 3.5, 3.0, 0.6, C.stoneLight);
  // low outer bailey wall in front
  wallBetween(-5.4, 3.0, 0.4, 3.4, 2.1, 0.55, C.stone);
  wallBetween(0.4, 3.4, 5.9, 3.0, 2.1, 0.55);

  // gateway arch in front of the keep
  (function gate() {
    const g = new THREE.Group();
    g.position.set(-0.4, 0, 2.2);
    const arch = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.6), new THREE.MeshBasicMaterial({ color: 0x30403f }));
    arch.position.set(0, 0.8, 0.02);
    g.add(arch);
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.475, 8, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x30403f }));
    top.position.set(0, 1.6, 0.02);
    g.add(top);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.24), mat(C.stoneDark));
    lintel.position.set(0, 2.02, 0);
    g.add(lintel);
    castle.add(g);
  })();

  // rocky ledges at the foot of the castle
  for (let i = 0; i < 7; i++) {
    const a = rand(0, TAU);
    const d = rand(6.4, 8.4);
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(rand(0.5, 1.1), 0), mat(pick([C.stoneDark, C.stone, 0xc3b596]), { flatShading: true }));
    rock.position.set(Math.cos(a) * d, rand(-0.2, 0.6), Math.sin(a) * d);
    rock.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
    rock.receiveShadow = true;
    castle.add(rock);
  }

  // castle pennants
  const castleFlags = [];
  const flagPositions = [
    { x: -0.4, z: -1.4, y: 11.6 + 5.0 + 0.55, color: C.crimson },
    { x: 1.9, z: -5.5, y: 12.4 + 4.8 + 0.55, color: C.gold }
  ];
  flagPositions.forEach((f) => {
    const flag = makeCloth(null, 1.25, 0.72, 5, 2, f.color, { amp: 0.12, speed: 2.6 });
    flag.position.set(f.x + 0.05, f.y, f.z);
    flag.rotation.y = -0.3;
    castle.add(flag);
    castleFlags.push(flag);
  });

  /* ---------------- forest ---------------- */
  function insideStands(x, z) {
    const dx = (x - STAD.cx) / (STAD.rx0 + STAD.tiers * STAD.tw + 2.4);
    const dz = (z - STAD.cz) / (STAD.rz0 + STAD.tiers * STAD.tz + 2.4);
    return dx * dx + dz * dz < 1;
  }

  const treeSpots = [];
  function plantTree(x, z, s, type) {
    treeSpots.push({
      x: x, z: z,
      y: terrainY(x, z),
      s: s,
      rot: rand(0, TAU),
      type: type,
      tint: pick(type === 'pine' ? [0x57745f, 0x4a6655, 0x63805f, 0x3f5c4d, 0x6a8265] : [0x7f9a6e, 0x8ba574, 0x6f8a60, 0x95ab7d])
    });
  }

  // ring of trees around the castle hill
  for (let i = 0; i < 30; i++) {
    const a = rand(0, TAU);
    const d = rand(HILL.rTop + 0.4, HILL.rBase + 0.6);
    const x = HILL.x + Math.cos(a) * d;
    const z = HILL.z + Math.sin(a) * d;
    if (z > -12.6 && Math.abs(x - HILL.x) < 11) continue;
    plantTree(x, z, rand(0.62, 1.15), rng() < 0.75 ? 'pine' : 'round');
  }
  // back-right forest
  for (let i = 0; i < 90; i++) {
    const x = rand(0.5, 41);
    const z = rand(-32.5, -13.5);
    if (insideStands(x, z)) continue;
    if (z > -14 && x < 6) continue;
    if (Math.hypot(x - HILL.x, z - HILL.z) < HILL.rBase + 0.8) continue;
    if (rng() < 0.22) continue;
    plantTree(x, z, rand(0.55, 1.3), rng() < 0.68 ? 'pine' : 'round');
  }
  // left back corner
  for (let i = 0; i < 40; i++) {
    const x = rand(-42, -25);
    const z = rand(-31, -16);
    if (insideStands(x, z)) continue;
    if (Math.hypot(x - HILL.x, z - HILL.z) < HILL.rBase + 0.8) continue;
    if (rng() < 0.35) continue;
    plantTree(x, z, rand(0.55, 1.2), 'pine');
  }
  // sparse trees on the front corners of the plinth
  [[-37, 12], [-36, 20], [37, 13], [38, 21], [33, -4], [-36, -3], [39, 25], [-38, 24]].forEach((p) => {
    if (insideStands(p[0], p[1])) return;
    plantTree(p[0] + rand(-1, 1), p[1] + rand(-1, 1), rand(0.7, 1.05), rng() < 0.5 ? 'pine' : 'round');
  });
  // big framing trees at the near corners of the base
  [[-38.0, 27.5, 2.5, 'pine'], [38.5, 26.0, 2.3, 'round'], [-34.5, 30.5, 1.75, 'round'], [35.0, 31.0, 1.65, 'pine']].forEach((p) => {
    if (insideStands(p[0], p[1])) return;
    plantTree(p[0], p[1], p[2], p[3]);
  });

  const pines = treeSpots.filter((t) => t.type === 'pine');
  const rounds = treeSpots.filter((t) => t.type === 'round');

  function instanceTrees(list, foliageGeo, trunkGeo, foliageColorBase) {
    if (!list.length) return;
    const foliage = new THREE.InstancedMesh(
      foliageGeo,
      mat(0xffffff, { roughness: 0.97, flatShading: true }),
      list.length
    );
    const trunks = new THREE.InstancedMesh(trunkGeo, mat(0xffffff, { roughness: 1 }), list.length);
    const col = new THREE.Color();
    list.forEach((t, i) => {
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.set(t.s, t.s * rand(0.92, 1.12), t.s);
      dummy.updateMatrix();
      foliage.setMatrixAt(i, dummy.matrix);
      foliage.setColorAt(i, col.setHex(t.tint));
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.setScalar(t.s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      trunks.setColorAt(i, col.setHex(C.trunk));
    });
    foliage.castShadow = true;
    foliage.receiveShadow = true;
    trunks.castShadow = true;
    trunks.receiveShadow = true;
    scene.add(foliage);
    scene.add(trunks);
  }

  const cone1 = new THREE.ConeGeometry(0.62, 1.5, 7); cone1.translate(0, 1.32, 0);
  const cone2 = new THREE.ConeGeometry(0.46, 1.2, 7); cone2.translate(0, 2.08, 0);
  const cone3 = new THREE.ConeGeometry(0.3, 0.9, 7); cone3.translate(0, 2.74, 0);
  const pineFoliageGeo = mergeGeos([cone1, cone2, cone3]);
  const pineTrunkGeo = new THREE.CylinderGeometry(0.09, 0.13, 1.0, 5); pineTrunkGeo.translate(0, 0.5, 0);
  instanceTrees(pines, pineFoliageGeo, pineTrunkGeo, C.pine);

  const roundFoliageGeo = new THREE.IcosahedronGeometry(0.95, 0); roundFoliageGeo.translate(0, 1.75, 0);
  roundFoliageGeo.scale(1, 1.12, 1);
  const roundTrunkGeo = new THREE.CylinderGeometry(0.1, 0.16, 1.35, 5); roundTrunkGeo.translate(0, 0.67, 0);
  instanceTrees(rounds, roundFoliageGeo, roundTrunkGeo, C.pine);

  // a few bushes and tufts near the pitch / castle
  for (let i = 0; i < 26; i++) {
    const a = rand(0, TAU);
    const rr = rand(30.5, 41);
    const x = Math.cos(a) * rr * 1.02;
    const z = Math.sin(a) * rr * 0.72 + 6;
    if (z < -12 || insideStands(x, z)) continue;
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(rand(0.24, 0.5), 0), mat(pick([0x7d9370, 0x68815f, 0x8da279]), { flatShading: true }));
    bush.position.set(x, rand(0.1, 0.35), z);
    bush.rotation.y = rand(0, TAU);
    bush.receiveShadow = true;
    scene.add(bush);
  }

  /* ---------------- distant hills ---------------- */
  // camera-facing layered ridge silhouettes, softened by a misty base fade
  const ridgeLayers = [
    {
      depth: -50, width: 182, height: 35, centerY: -12, color: [236, 240, 231], tree: [228, 234, 223],
      base: 54, peaks: [{ x: 0.22, w: 0.13, h: 13 }, { x: 0.55, w: 0.1, h: 17 }, { x: 0.8, w: 0.14, h: 11 }],
      seed: 3, trees: 54, scatter: 0, f: 1.7
    },
    {
      depth: -41, width: 160, height: 29, centerY: -6.5, color: [225, 233, 219], tree: [214, 224, 208],
      base: 58, peaks: [{ x: 0.3, w: 0.16, h: 11 }, { x: 0.68, w: 0.12, h: 14 }],
      seed: 8, trees: 62, scatter: 60, f: 2.4
    },
    {
      depth: -33, width: 138, height: 23, centerY: -3.2, color: [213, 224, 207], tree: [200, 213, 195],
      base: 62, peaks: [{ x: 0.42, w: 0.2, h: 9 }, { x: 0.78, w: 0.14, h: 8 }],
      seed: 13, trees: 70, scatter: 140, f: 3.1
    }
  ];
  ridgeLayers.forEach((L, li) => {
    const tex = makeTex(512, 96, (g, w, h) => {
      const rnd = mulberry32(L.seed * 7919 + 17);
      const crest = (x) => {
        const u = x / w;
        let v = L.base;
        L.peaks.forEach((p) => {
          v -= p.h * Math.exp(-Math.pow((u - p.x) / p.w, 2));
        });
        v += Math.sin(u * Math.PI * 2 * L.f + L.seed) * 1.8 + Math.sin(u * Math.PI * 12.3 + L.seed * 2.1) * 0.9;
        return clamp(v, 26, 78);
      };
      const grd = g.createLinearGradient(0, L.base - 18, 0, h);
      grd.addColorStop(0, `rgba(${L.color[0]},${L.color[1]},${L.color[2]},1)`);
      grd.addColorStop(0.6, `rgba(${L.color[0]},${L.color[1]},${L.color[2]},0.96)`);
      grd.addColorStop(1, `rgba(${L.color[0]},${L.color[1]},${L.color[2]},0)`);
      g.fillStyle = grd;
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 2) g.lineTo(x, crest(x));
      g.lineTo(w, h);
      g.closePath();
      g.fill();

      // forest stipple on the slope
      g.fillStyle = `rgba(${L.tree[0]},${L.tree[1]},${L.tree[2]},0.8)`;
      for (let i = 0; i < L.scatter; i++) {
        const x = rnd() * w;
        const cy = crest(x) + 3 + rnd() * 16;
        if (cy > h - 6) continue;
        const t = 1 + rnd() * 2.2;
        g.beginPath();
        g.moveTo(x - t, cy + t * 1.6);
        g.lineTo(x, cy);
        g.lineTo(x + t, cy + t * 1.6);
        g.closePath();
        g.fill();
      }

      // conifer teeth along the crest
      g.fillStyle = `rgba(${L.tree[0]},${L.tree[1]},${L.tree[2]},0.95)`;
      for (let i = 0; i < L.trees; i++) {
        const x = rnd() * w;
        const cy = crest(x) + 1.2;
        const th = 4 + rnd() * 9;
        const tw = 1.6 + rnd() * 2.6;
        g.beginPath();
        g.moveTo(x - tw, cy);
        g.lineTo(x, cy - th);
        g.lineTo(x + tw, cy);
        g.closePath();
        g.fill();
      }
    });
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(L.width, L.height),
      new THREE.MeshBasicMaterial({
        map: tex, transparent: true, depthWrite: false, toneMapped: false,
        side: THREE.DoubleSide, fog: false
      })
    );
    mesh.position.set(L.depth, L.centerY, L.depth);
    mesh.rotation.y = Math.PI / 4;
    mesh.renderOrder = -4 + li;
    scene.add(mesh);
  });

  /* ---------------- mist ---------------- */
  const mistTex = makeTex(64, 64, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, 'rgba(250, 247, 239, 0)');
    grd.addColorStop(0.32, 'rgba(250, 247, 239, 0.72)');
    grd.addColorStop(0.55, 'rgba(250, 247, 239, 0.85)');
    grd.addColorStop(0.8, 'rgba(250, 247, 239, 0.35)');
    grd.addColorStop(1, 'rgba(250, 247, 239, 0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
  });
  const mistLayers = [];
  const mistSpecs = [
    { x: -6, y: 4.2, z: -22.5, w: 54, h: 7.5, o: 0.22, sway: 0.05 },
    { x: 12, y: 4.6, z: -16.5, w: 46, h: 6, o: 0.16, sway: 0.035 },
    { x: -22, y: 4.4, z: -13.5, w: 30, h: 5, o: 0.2, sway: 0.045 },
    { x: 26, y: 9.2, z: -28, w: 42, h: 8, o: 0.2, sway: 0.03 }
  ];
  mistSpecs.forEach((s) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(s.w, s.h),
      new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, opacity: s.o, depthWrite: false, toneMapped: false })
    );
    m.position.set(s.x, s.y, s.z);
    m.rotation.y = Math.PI / 4;
    m.renderOrder = 5;
    m.userData.x0 = s.x;
    m.userData.sway = s.sway;
    scene.add(m);
    mistLayers.push(m);
  });

  /* ---------------- birds ---------------- */
  const birdMat = mat(0x465856, { roughness: 0.92 });
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
    0, 0, 0,
    1.05, 0.16, -0.1,
    0.24, 0.03, 0.5
  ]), 3));
  wingGeo.computeVertexNormals();
  const bodyGeo = new THREE.BoxGeometry(0.16, 0.1, 0.62);
  const birds = [];
  const flockOffsets = [
    [0, 0], [-1.55, 1.25], [1.55, 1.25], [-3.1, 2.5], [3.1, 2.5], [-4.65, 3.8], [4.65, 3.8]
  ];
  flockOffsets.forEach((off, i) => {
    const g = new THREE.Group();
    const wr = new THREE.Mesh(wingGeo, birdMat);
    const wl = new THREE.Mesh(wingGeo, birdMat);
    wl.scale.x = -1;
    const bd = new THREE.Mesh(bodyGeo, birdMat);
    g.add(bd, wr, wl);
    g.scale.setScalar(0.92 + (i % 3) * 0.07);
    scene.add(g);
    birds.push({
      g: g,
      wr: wr,
      wl: wl,
      offX: off[0] * 0.88,
      offZ: off[1] * 0.9,
      yOff: rand(-0.5, 0.7),
      flap: 6.2 + (i % 4) * 0.7,
      phase: i * 0.55
    });
  });
  const flock = { cx: 3, cz: -27, r: 8.5, y: 25.5, speed: 0.075 };

  /* ============================================================
     RIDERS
     ============================================================ */
  function geomAt(geo, pos, rot, scl) {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2]));
    m.compose(new THREE.Vector3(pos[0], pos[1], pos[2]), q, new THREE.Vector3(scl ? scl[0] : 1, scl ? scl[1] : 1, scl ? scl[2] : 1));
    geo.applyMatrix4(m);
    return geo;
  }

  const broomStickGeo = new THREE.CylinderGeometry(0.05, 0.068, 2.95, 6);
  broomStickGeo.rotateX(Math.PI / 2);
  broomStickGeo.translate(0, 0, 0.16);
  const bristleGeo = new THREE.ConeGeometry(0.32, 1.1, 7);
  bristleGeo.rotateX(Math.PI / 2);
  bristleGeo.translate(0, 0, -1.78);
  const bindingGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.2, 6);
  bindingGeo.rotateX(Math.PI / 2);
  bindingGeo.translate(0, 0, -1.3);
  const bandGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.14, 6);
  bandGeo.rotateX(Math.PI / 2);
  bandGeo.translate(0, 0, 1.0);

  const robeGeoTemplate = (function () {
    const torso = geomAt(new THREE.BoxGeometry(0.36, 0.5, 0.28, 1, 1, 1), [0, 0.84, 0.1], [0.34, 0, 0]);
    const legL = geomAt(new THREE.BoxGeometry(0.13, 0.42, 0.22), [0.14, 0.5, -0.2], [0.52, 0, 0]);
    const legR = geomAt(new THREE.BoxGeometry(0.13, 0.42, 0.22), [-0.14, 0.5, -0.2], [0.52, 0, 0]);
    const armGeo = () => {
      const g = new THREE.CylinderGeometry(0.045, 0.038, 0.5, 5);
      g.translate(0, -0.25, 0);
      g.rotateX(-1.15);
      return g;
    };
    const armL = geomAt(armGeo(), [0.2, 0.95, 0.28], [0, 0, -0.3]);
    const armR = geomAt(armGeo(), [-0.2, 0.95, 0.28], [0, 0, 0.3]);
    return mergeGeos([torso, legL, legR, armL, armR]);
  })();

  const bootGeoTemplate = (function () {
    return mergeGeos([
      geomAt(new THREE.BoxGeometry(0.16, 0.15, 0.32), [0.15, 0.37, -0.42], [0.28, 0, 0]),
      geomAt(new THREE.BoxGeometry(0.16, 0.15, 0.32), [-0.15, 0.37, -0.42], [0.28, 0, 0])
    ]);
  })();

  const trimGeoTemplate = (function () {
    return mergeGeos([
      geomAt(new THREE.BoxGeometry(0.385, 0.075, 0.31), [0, 0.62, 0.08], [0.34, 0, 0]),
      geomAt(new THREE.BoxGeometry(0.1, 0.2, 0.06), [0.15, 0.98, 0.31], [0.3, 0, -0.2]),
      geomAt(new THREE.BoxGeometry(0.1, 0.2, 0.06), [-0.15, 0.98, 0.31], [0.3, 0, 0.2])
    ]);
  })();

  const headGeo = new THREE.SphereGeometry(0.172, 8, 6);
  const hairGeo = new THREE.SphereGeometry(0.181, 8, 5);
  const scarfRingGeo = new THREE.TorusGeometry(0.155, 0.058, 4, 10);
  scarfRingGeo.rotateX(Math.PI / 2);
  const glassesGeo = new THREE.TorusGeometry(0.055, 0.011, 4, 8);

  const CAPE_LEN = 1.68;
  function makeCape(color) {
    const geo = new THREE.PlaneGeometry(0.62, CAPE_LEN, 4, 7);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, -0.86);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i);
      const k = clamp((-z - 0.05) / CAPE_LEN, 0, 1);
      p.setY(i, -0.05 - k * 0.32);
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
    const base = Float32Array.from(p.array);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      color: color, side: THREE.DoubleSide, roughness: 0.94, metalness: 0
    }));
    m.castShadow = true;
    m.receiveShadow = true;
    return { mesh: m, geo: geo, base: base };
  }

  function makeScarfTail(color) {
    const geo = new THREE.PlaneGeometry(0.24, 1.38, 2, 8);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, -0.69);
    const base = Float32Array.from(geo.attributes.position.array);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      color: color, side: THREE.DoubleSide, roughness: 0.95
    }));
    m.castShadow = true;
    return { mesh: m, geo: geo, base: base };
  }

  const teams = {
    gryffindor: {
      robe: 0xb23a40,
      cape: 0x8a262c,
      trim: 0xeac066,
      scarf: 0xd4554a,
      broom: 0xa17c4f,
      hair: [0x3a2a1e, 0x6b3d24, 0xb98a52, 0x2b211c]
    },
    slytherin: {
      robe: 0x2f6b57,
      cape: 0x1f4a3b,
      trim: 0xdfe3da,
      scarf: 0x4b9c80,
      broom: 0x8a7a5c,
      hair: [0xd3c193, 0x2c2620, 0x4a3a2a, 0x8a7550]
    }
  };

  function buildRider(teamKey, opts) {
    const T = teams[teamKey];
    const o = opts || {};
    const rig = new THREE.Group();
    const bank = new THREE.Group();
    bank.scale.setScalar(1.4);
    rig.add(bank);

    const broom = new THREE.Group();
    const stick = new THREE.Mesh(broomStickGeo, mat(T.broom, { roughness: 0.8 }));
    stick.castShadow = true;
    broom.add(stick);
    const bristles = new THREE.Mesh(bristleGeo, mat(0xc9b183, { roughness: 1, flatShading: true }));
    bristles.castShadow = true;
    broom.add(bristles);
    const binding = new THREE.Mesh(bindingGeo, mat(0x9a7a4e));
    broom.add(binding);
    const band = new THREE.Mesh(bandGeo, mat(T.trim, { roughness: 0.55, metalness: 0.25 }));
    broom.add(band);
    bank.add(broom);

    const robe = new THREE.Mesh(robeGeoTemplate, mat(T.robe, { roughness: 0.9 }));
    robe.castShadow = true;
    bank.add(robe);
    const boots = new THREE.Mesh(bootGeoTemplate, mat(0x3b332a));
    boots.castShadow = true;
    bank.add(boots);
    const trim = new THREE.Mesh(trimGeoTemplate, mat(T.trim, { roughness: 0.65, metalness: 0.1 }));
    trim.castShadow = true;
    bank.add(trim);

    const skin = mat(pick([0xe7c3a0, 0xd4a97f, 0xba8a63, 0x9a6a4b, 0xf0d3b6]), { roughness: 0.85 });
    const head = new THREE.Mesh(headGeo, skin);
    head.position.set(0, 1.19, 0.31);
    head.castShadow = true;
    bank.add(head);

    const hair = new THREE.Mesh(hairGeo, mat(pick(T.hair), { roughness: 0.95 }));
    hair.position.set(0, 1.255, 0.275);
    hair.scale.set(1.03, 0.68, 1.04);
    bank.add(hair);

    const scarfRing = new THREE.Mesh(scarfRingGeo, mat(T.scarf, { roughness: 0.9 }));
    scarfRing.position.set(0, 1.005, 0.28);
    bank.add(scarfRing);

    if (o.harryGlasses) {
      const g1 = new THREE.Mesh(glassesGeo, mat(0x2b2620));
      const g2 = new THREE.Mesh(glassesGeo, mat(0x2b2620));
      g1.position.set(0.072, 1.205, 0.47);
      g2.position.set(-0.072, 1.205, 0.47);
      bank.add(g1, g2);
      // little lightning scar
      const scar = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.1), new THREE.MeshBasicMaterial({ color: 0xb4735b }));
      scar.position.set(0.07, 1.3, 0.435);
      bank.add(scar);
    }

    const cape = makeCape(T.cape);
    cape.mesh.position.set(0, 0.99, 0.03);
    bank.add(cape.mesh);

    const scarfTail = makeScarfTail(T.trim);
    scarfTail.mesh.position.set(0.13, 0.985, 0.18);
    bank.add(scarfTail.mesh);

    if (o.hero) {
      // hero marker: a slim gold collar and a slightly brighter cape
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.02, 4, 9), goldMat());
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.93, 0.26);
      bank.add(collar);
    }

    scene.add(rig);
    return {
      rig: rig,
      bank: bank,
      cape: cape,
      scarf: scarfTail,
      team: teamKey,
      role: o.role || 'chaser',
      bobPhase: rand(0, TAU),
      roll: 0
    };
  }

  /* ---------------- flight paths ---------------- */
  function loopPath(cx, cz, rx, rz, y, amp, dir, phase, wob) {
    const pts = [];
    const n = 11;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU * dir + phase;
      const w = 1 + wob * Math.sin(a * 2 + phase * 1.7) + wob * 0.4 * Math.sin(a * 3 + 0.6);
      pts.push(new THREE.Vector3(
        cx + Math.cos(a) * rx * w,
        y + Math.sin(a * 2 + phase) * amp + Math.sin(a * 3 + phase * 0.7) * amp * 0.35,
        cz + Math.sin(a) * rz * w
      ));
    }
    return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.55);
  }

  const snitchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-11.4, 6.0, 15.2),
    new THREE.Vector3(0.4, 7.3, 18.4),
    new THREE.Vector3(11.6, 8.8, 12.8),
    new THREE.Vector3(15.4, 6.5, 4.6),
    new THREE.Vector3(7.2, 10.0, -1.3),
    new THREE.Vector3(-4.2, 7.8, 0.2),
    new THREE.Vector3(-13.2, 5.4, 4.0),
    new THREE.Vector3(-15.2, 8.4, 10.9)
  ], true, 'catmullrom', 0.6);

  const players = [];
  function spawnPlayer(teamKey, role, curve, speed, u0, opts) {
    const p = buildRider(teamKey, Object.assign({ role: role }, opts || {}));
    p.curve = curve;
    p.speed = speed;
    p.u = u0;
    p.bobAmp = rand(0.05, 0.16);
    players.push(p);
    return p;
  }

  // gryffindor
  spawnPlayer('gryffindor', 'chaser', loopPath(0, 8, 11.5, 7.0, 7.9, 1.4, 1, 0.0, 0.13), 0.135, 0.02);
  spawnPlayer('gryffindor', 'chaser', loopPath(1.6, 7.4, 8.0, 8.4, 8.9, 1.1, -1, 1.9, 0.16), 0.15, 0.34);
  spawnPlayer('gryffindor', 'chaser', loopPath(-2.0, 8.2, 13.6, 4.7, 7.1, 1.3, 1, 4.0, 0.1), 0.125, 0.63);
  spawnPlayer('gryffindor', 'beater', loopPath(0, 8, 15.2, 9.6, 11.2, 1.1, -1, 2.5, 0.1), 0.115, 0.18);
  spawnPlayer('gryffindor', 'beater', loopPath(2.0, 8.0, 12.0, 6.1, 12.0, 1.4, 1, 0.7, 0.11), 0.12, 0.77);
  spawnPlayer('gryffindor', 'keeper', loopPath(13.7, 8, 1.9, 4.4, 5.5, 0.9, 1, 0.5, 0.07), 0.075, 0.5);

  const harry = spawnPlayer('gryffindor', 'seeker', snitchCurve, 0.135, 0.3, { hero: true, harryGlasses: true });
  harry.chase = { lag: 0.038, lat: 1.05, y: -0.42 };
  harry.scarf.mesh.material.color.setHex(0xf3e8cf);
  harry.scarf.mesh.material.emissive.setHex(0x6b5c40);
  harry.scarf.mesh.material.emissiveIntensity = 0.25;

  // slytherin
  spawnPlayer('slytherin', 'chaser', loopPath(0, 8, 12.0, 7.9, 9.8, 1.2, -1, 2.2, 0.13), 0.125, 0.45);
  spawnPlayer('slytherin', 'chaser', loopPath(-1.6, 8.5, 8.8, 8.7, 10.6, 1.0, 1, 4.4, 0.15), 0.145, 0.12);
  spawnPlayer('slytherin', 'chaser', loopPath(2.0, 7.6, 14.0, 5.1, 9.0, 1.2, -1, 0.9, 0.1), 0.12, 0.86);
  spawnPlayer('slytherin', 'beater', loopPath(0, 8, 16.0, 10.0, 12.4, 1.0, 1, 3.3, 0.1), 0.11, 0.4);
  spawnPlayer('slytherin', 'beater', loopPath(-2.0, 8.1, 12.4, 6.5, 11.6, 1.2, -1, 5.2, 0.12), 0.118, 0.69);
  spawnPlayer('slytherin', 'keeper', loopPath(-13.7, 8, 1.9, 4.4, 6.1, 1.0, -1, 0.9, 0.07), 0.07, 0.2);

  const draco = spawnPlayer('slytherin', 'seeker', snitchCurve, 0.135, 0.3, {});
  draco.chase = { lag: 0.085, lat: -1.5, y: 0.55 };

  /* ---------------- props: quaffle, bludgers, snitch ---------------- */
  const quaffle = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mat(0x8d342e, { roughness: 0.55 }));
  quaffle.castShadow = true;
  scene.add(quaffle);

  const bludgers = [];
  for (let i = 0; i < 2; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.21, 7, 6), mat(0x3b4040, { roughness: 0.42, metalness: 0.45 }));
    b.castShadow = true;
    scene.add(b);
    bludgers.push(b);
  }

  const snitch = new THREE.Group();
  const snitchBall = new THREE.Mesh(new THREE.SphereGeometry(0.27, 8, 6), goldMat());
  snitch.add(snitchBall);
  const snitchWingMat = new THREE.MeshStandardMaterial({ color: 0xf9e8b6, side: THREE.DoubleSide, roughness: 0.35, metalness: 0.2, emissive: 0x7a5514, emissiveIntensity: 0.55 });
  const sWingGeo = new THREE.PlaneGeometry(0.64, 0.3);
  sWingGeo.rotateX(-Math.PI / 2);
  sWingGeo.translate(0.38, 0, 0);
  const swL = new THREE.Mesh(sWingGeo, snitchWingMat);
  const swR = new THREE.Mesh(sWingGeo, snitchWingMat);
  swR.scale.x = -1;
  snitch.add(swL, swR);
  scene.add(snitch);

  const glowTex = makeTex(64, 64, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grd.addColorStop(0, 'rgba(255, 244, 200, 1)');
    grd.addColorStop(0.18, 'rgba(255, 224, 141, 0.95)');
    grd.addColorStop(0.45, 'rgba(255, 198, 92, 0.42)');
    grd.addColorStop(1, 'rgba(255, 190, 80, 0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
  });
  const glowSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xffc65e, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.9
  }));
  glowSprite.scale.setScalar(2.9);
  snitch.add(glowSprite);

  const snitchSparkles = [];
  for (let i = 0; i < 4; i++) {
    const sm = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: 0xffeab0, transparent: true, opacity: 0.7,
      depthWrite: false, toneMapped: false
    }));
    sm.scale.setScalar(0.32 + (i % 2) * 0.12);
    scene.add(sm);
    snitchSparkles.push({ s: sm, r: 0.42 + (i % 2) * 0.18, ph: i * 1.65 });
  }

  const trail = [];
  const TRAIL_N = 14;
  for (let i = 0; i < TRAIL_N; i++) {
    const sm = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: 0xffb845, transparent: true, opacity: 0.62 * (1 - i / TRAIL_N),
      depthWrite: false, toneMapped: false
    }));
    const s = 0.92 * (1 - i / TRAIL_N) + 0.1;
    sm.scale.setScalar(s);
    scene.add(sm);
    trail.push({ sprite: sm, pos: new THREE.Vector3() });
  }
  const trailHistory = [];
  for (let i = 0; i < TRAIL_N; i++) trailHistory.push(new THREE.Vector3(-11.4, 6.0, 15.2));
  let trailTimer = 0;

  /* ---------------- animation state ---------------- */
  const QUAFFLE_SEQ = [
    { a: 0, b: 1, dur: 1.6 },
    { a: 1, b: 2, dur: 1.4 },
    { a: 2, b: 0, dur: 1.8 }
  ];
  let passIdx = 0;
  let passT = 0;

  function smoothstep(t) { return t * t * (3 - 2 * t); }

  function curlRider(p, t, dt) {
    const u = p.u;
    const pos = p.curve.getPointAt(u);
    const tan = p.curve.getTangentAt(u);
    const tan2 = p.curve.getTangentAt((u + 0.012) % 1);
    const turn = tan.z * tan2.x - tan.x * tan2.z;
    const targetRoll = clamp(turn * 30, -0.92, 0.92);
    p.roll += (targetRoll - p.roll) * Math.min(1, dt * 4.5);

    p.rig.position.copy(pos);
    p.rig.position.y += Math.sin(t * 1.9 + p.bobPhase) * p.bobAmp;
    p.rig.up.set(0, 1, 0);
    p.rig.lookAt(pos.x + tan.x, p.rig.position.y + tan.y, pos.z + tan.z);
    p.bank.rotation.z = p.roll;
    p.bank.rotation.x = 0.1 + Math.sin(t * 1.6 + p.bobPhase * 1.7) * 0.045 + p.speed * 0.25;
  }

  function flutterCape(cape, t, phase, intensity) {
    const attr = cape.geo.attributes.position;
    const arr = attr.array;
    const base = cape.base;
    for (let i = 0; i < arr.length; i += 3) {
      const z = base[i + 2];
      const k = clamp((-z - 0.05) / CAPE_LEN, 0, 1);
      const bx = base[i];
      arr[i] = bx + Math.sin(t * 6.5 + phase + k * 4.2 + bx * 2.5) * 0.05 * k * intensity;
      arr[i + 1] = base[i + 1] + Math.sin(t * 8.5 + phase + k * 5.6 + bx * 2.0) * 0.075 * k * intensity +
        Math.sin(t * 13 + phase) * 0.02 * k;
      arr[i + 2] = z;
    }
    attr.needsUpdate = true;
  }

  function flutterScarf(scarf, t, phase, intensity) {
    const attr = scarf.geo.attributes.position;
    const arr = attr.array;
    const base = scarf.base;
    for (let i = 0; i < arr.length; i += 3) {
      const z = base[i + 2];
      const k = clamp(-z / 1.0, 0, 1);
      arr[i] = base[i] + Math.sin(t * 9 + phase + k * 3.4) * 0.11 * k * intensity;
      arr[i + 1] = base[i + 1] + Math.sin(t * 11.5 + phase + k * 4.1) * 0.055 * k * intensity;
    }
    attr.needsUpdate = true;
  }

  function applyChase(p, t, dt, snitchU) {
    const u = (snitchU - p.chase.lag + 1) % 1;
    const pos = snitchCurve.getPointAt(u);
    const tan = snitchCurve.getTangentAt(u);
    const tan2 = snitchCurve.getTangentAt((u + 0.012) % 1);
    const lat = new THREE.Vector3(tan.z, 0, -tan.x).normalize().multiplyScalar(p.chase.lat);
    pos.add(lat);
    pos.y += p.chase.y + Math.sin(t * 2.1 + p.bobPhase) * 0.15;

    const turn = tan.z * tan2.x - tan.x * tan2.z;
    const targetRoll = clamp(turn * 34, -1.0, 1.0);
    p.roll += (targetRoll - p.roll) * Math.min(1, dt * 5);

    p.rig.position.copy(pos);
    p.rig.up.set(0, 1, 0);
    p.rig.lookAt(pos.x + tan.x, pos.y + tan.y * 0.6, pos.z + tan.z);
    p.bank.rotation.z = p.roll;
    p.bank.rotation.x = 0.15;
    p.cape.mesh.rotation.z = 0; // keep cape aligned
  }

  let snitchU = 0.3;

  function updatePlayers(t, dt) {
    snitchU = (t * 0.132 + 0.3) % 1;

    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      if (p.role === 'seeker') continue;
      p.u = (p.u + dt * p.speed) % 1;
      curlRider(p, t, dt);
    }
    applyChase(harry, t, dt, snitchU);
    applyChase(draco, t, dt, snitchU);

    // cape + scarf motion
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      const intensity = 0.8 + Math.min(0.8, p.speed * 4);
      flutterCape(p.cape, t, p.bobPhase, intensity);
      flutterScarf(p.scarf, t, p.bobPhase + 1.3, intensity);
    }

    // snitch flight
    const sp = snitchCurve.getPointAt(snitchU);
    const stan = snitchCurve.getTangentAt(snitchU);
    sp.y += Math.sin(t * 7.3) * 0.24;
    sp.x += Math.cos(t * 9.1) * 0.16;
    sp.z += Math.sin(t * 6.5 + 1.2) * 0.16;
    snitch.position.copy(sp);
    snitch.lookAt(sp.x + stan.x, sp.y + stan.y, sp.z + stan.z);
    swL.rotation.z = Math.sin(t * 26) * 0.85 - 0.25;
    swR.rotation.z = -Math.sin(t * 26) * 0.85 + 0.25;
    glowSprite.material.opacity = 0.8 + Math.sin(t * 8) * 0.18;
    for (let i = 0; i < snitchSparkles.length; i++) {
      const k = snitchSparkles[i];
      const a = t * (1.7 + i * 0.32) + k.ph;
      k.s.position.set(
        sp.x + Math.cos(a) * k.r,
        sp.y + Math.sin(a * 1.4) * 0.3 + 0.06,
        sp.z + Math.sin(a) * k.r
      );
      k.s.material.opacity = 0.35 + 0.35 * (0.5 + 0.5 * Math.sin(t * 6.5 + i * 1.7));
    }

    // snitch trail
    trailTimer += dt;
    if (trailTimer > 0.035) {
      trailTimer = 0;
      trailHistory.unshift(sp.clone());
      trailHistory.pop();
    }
    for (let i = 0; i < TRAIL_N; i++) {
      const hp = trailHistory[i];
      const sm = trail[i].sprite;
      sm.position.copy(hp);
      sm.material.opacity = 0.5 * Math.pow(1 - i / TRAIL_N, 1.6);
    }

    // quaffle passing
    const seg = QUAFFLE_SEQ[passIdx];
    passT += dt / seg.dur;
    while (passT >= 1) {
      passT -= 1;
      passIdx = (passIdx + 1) % QUAFFLE_SEQ.length;
    }
    const a = players[QUAFFLE_SEQ[passIdx].a];
    const b = players[QUAFFLE_SEQ[passIdx].b];
    const tt = smoothstep(clamp(passT, 0, 1));
    quaffle.position.set(
      a.rig.position.x + (b.rig.position.x - a.rig.position.x) * tt,
      a.rig.position.y + (b.rig.position.y - a.rig.position.y) * tt + Math.sin(Math.PI * tt) * 2.6,
      a.rig.position.z + (b.rig.position.z - a.rig.position.z) * tt
    );
    quaffle.rotation.x += dt * 4;
    quaffle.rotation.z += dt * 2.4;

    // bludgers orbit beaters
    for (let i = 0; i < bludgers.length; i++) {
      const host = players[i === 0 ? 3 : 10];
      const ang = t * (0.9 + i * 0.22) + i * 2.1;
      const b = bludgers[i];
      b.position.set(
        host.rig.position.x + Math.cos(ang) * 2.4,
        host.rig.position.y + Math.sin(ang * 1.4) * 0.9 - 0.2,
        host.rig.position.z + Math.sin(ang) * 2.4
      );
      b.rotation.y += dt * 2;
    }
  }

  /* ---------------- environment animation ---------------- */
  function updateEnvironment(t) {
    updateCloths(t);
    for (let i = 0; i < mistLayers.length; i++) {
      const m = mistLayers[i];
      m.position.x = m.userData.x0 + Math.sin(t * 0.07 + i * 1.7) * m.userData.sway * 12;
    }
    {
      const a = t * flock.speed + 1.2;
      const leadX = flock.cx + Math.cos(a) * flock.r;
      const leadZ = flock.cz + Math.sin(a) * flock.r * 0.6;
      const leadY = flock.y + Math.sin(t * 0.32) * 0.6;
      const dx = -Math.sin(a), dz = Math.cos(a) * 0.6;
      const dl = Math.hypot(dx, dz) || 1;
      const fx = dx / dl, fz = dz / dl;
      const rx = fz, rz = -fx;
      for (let i = 0; i < birds.length; i++) {
        const b = birds[i];
        const x = leadX + rx * b.offX - fx * b.offZ;
        const z = leadZ + rz * b.offX - fz * b.offZ;
        const y = leadY + b.yOff;
        b.g.position.set(x, y, z);
        b.g.lookAt(x + fx, y, z + fz);
        const flap = Math.sin(t * b.flap + b.phase) * 0.75;
        b.wr.rotation.z = flap;
        b.wl.rotation.z = -flap;
      }
    }
  }

  /* ---------------- loop ---------------- */
  const clock = new THREE.Clock();
  let elapsed = 0;

  function render() {
    renderer.setRenderTarget(sceneRT);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCamera);
  }

  function tick() {
    requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;
    updateEnvironment(elapsed);
    updatePlayers(elapsed, dt);
    render();
  }

  /* ---------------- display scaling (CSS pixelation) ---------------- */
  function fit() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let s = Math.min(vw / W, vh / H);
    s = Math.max(1, Math.floor(s));
    if (s >= 3 && Math.min(vw / W, vh / H) >= 3.5) s = Math.floor(s * 2) / 2;
    canvas.style.width = (W * s) + 'px';
    canvas.style.height = (H * s) + 'px';
  }
  window.addEventListener('resize', fit);
  fit();

  // warm up shaders before starting so the first frame is clean
  renderer.compile(scene, camera);
  tick();
})();


