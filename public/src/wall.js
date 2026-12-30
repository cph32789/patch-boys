// The 3D drywall wall: draws the tools and what happens when they hit.
// It only draws; who won is decided by rules.js.
import * as THREE from '../vendor/three.min.js';

const WALL_COLOR = '#48708a';
const HOLE_Y = 0.15;
const rand = (min, max) => min + Math.random() * (max - min);
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const sound = (name) => window.PatchSound.play(name);

// ---------- textures, all drawn in code ----------

function canvas(width, height, draw) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  draw(c.getContext('2d'), width, height);
  return c;
}

function texture(source, { color = true, repeat } = {}) {
  const t = new THREE.CanvasTexture(source);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
  }
  t.anisotropy = 4;
  return t;
}

function dot(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function softDot(ctx, x, y, r, inner, outer) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  dot(ctx, x, y, r, g);
}

// Turns the brightness of a drawing into surface bumps.
function normalFrom(height, strength) {
  const { width: w, height: h } = height;
  const src = height.getContext('2d').getImageData(0, 0, w, h).data;
  return canvas(w, h, (ctx) => {
    const out = ctx.createImageData(w, h);
    const at = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const n = new THREE.Vector3((at(x - 1, y) - at(x + 1, y)) * strength, (at(x, y + 1) - at(x, y - 1)) * strength, 1).normalize();
        out.data.set([n.x * 127 + 128, n.y * 127 + 128, n.z * 127 + 128, 255], (y * w + x) * 4);
      }
    }
    ctx.putImageData(out, 0, 0);
  });
}

function speckle(size, base, count, radius, light, dark) {
  return canvas(size, size, (ctx) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < count; i++) {
      const x = rand(0, size);
      const y = rand(0, size);
      const r = rand(...radius);
      const color = Math.random() < 0.5 ? light : dark;
      // Repeat dots across the edges so the tiles join without seams.
      for (const dx of [-size, 0, size]) {
        for (const dy of [-size, 0, size]) softDot(ctx, x + dx, y + dy, r, color, 'rgba(128,128,128,0)');
      }
    }
  });
}

// ---------- scene ----------

const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const environment = new THREE.PMREMGenerator(renderer).fromScene(new THREE.RoomEnvironment(), 0.04).texture;

function lights(scene) {
  scene.environment = environment;
  scene.environmentIntensity = 0.3;
  scene.add(new THREE.HemisphereLight('#fff6ea', '#2b211c', 0.45));
  const sun = new THREE.DirectionalLight('#ffe8c4', 2.6);
  sun.position.set(-5, 5, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.001;
  scene.add(sun);
}

const scene = new THREE.Scene();
lights(scene);
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
const CAMERA_Z = 10.5;

function mesh(geometry, material, parent = scene) {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
const standard = (options) => new THREE.MeshStandardMaterial(options);

// Jagged outline of the hole, also used for the patch that fills it.
const outline = Array.from({ length: 22 }, (_, i) => {
  const a = (i / 22) * Math.PI * 2;
  const r = (i % 2 ? 0.72 : 0.92) + rand(-0.12, 0.12);
  return new THREE.Vector2(Math.cos(a) * r, HOLE_Y + Math.sin(a) * r * 0.85);
});

function buildRoom() {
  const bumps = speckle(512, '#808080', 9000, [2, 6], 'rgba(255,255,255,.55)', 'rgba(0,0,0,.45)');
  const paint = speckle(512, WALL_COLOR, 220, [30, 90], 'rgba(255,255,255,.02)', 'rgba(0,0,0,.02)');
  const face = standard({
    map: texture(paint, { repeat: 0.25 }),
    normalMap: texture(normalFrom(bumps, 2.2), { color: false, repeat: 0.45 }),
    roughness: 0.82,
  });
  const core = standard({ color: '#ded9cc', roughness: 1 });

  const shape = new THREE.Shape([[-8, -8], [8, -8], [8, 8], [-8, 8]].map(([x, y]) => new THREE.Vector2(x, y)));
  shape.holes.push(new THREE.Path(outline));
  const wall = mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: false }), [face, core]);
  wall.position.z = -0.22;
  wall.castShadow = true;

  // Inside the wall: darkness and a wooden stud.
  mesh(new THREE.PlaneGeometry(4, 4), standard({ color: '#1b1411', roughness: 1 })).position.z = -0.9;
  const grain = canvas(128, 512, (ctx) => {
    ctx.fillStyle = '#b98a55';
    ctx.fillRect(0, 0, 128, 512);
    for (let i = 0; i < 60; i++) {
      ctx.strokeStyle = `rgba(90,55,25,${rand(0.1, 0.45)})`;
      ctx.lineWidth = rand(1, 3);
      const x = rand(0, 128);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + rand(-12, 12), 170, x + rand(-12, 12), 340, x + rand(-8, 8), 512);
      ctx.stroke();
    }
  });
  mesh(new THREE.BoxGeometry(0.42, 4, 0.3), standard({ map: texture(grain), roughness: 0.8 })).position.set(0.25, 0, -0.65);

  const cracks = canvas(512, 512, (ctx) => {
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const [grow, width, color] of [[1.09, 9, 'rgba(20,30,40,.35)'], [1.03, 8, '#d8d0bd'], [1.0, 4, '#f4f0e4']]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (const p of [...outline, outline[0]]) {
        const jitter = grow + rand(-0.025, 0.025);
        ctx.lineTo(256 + p.x * jitter * 128, 256 - (p.y - HOLE_Y) * jitter * 128);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 9; i++) {
      const start = outline[Math.floor(rand(0, outline.length))];
      let x = 256 + start.x * 128;
      let y = 256 - (start.y - HOLE_Y) * 128;
      let a = Math.atan2(y - 256, x - 256);
      for (let w = 3.5; w > 0.5; w -= 0.6) {
        ctx.strokeStyle = 'rgba(30,35,40,.75)';
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(x, y);
        a += rand(-0.7, 0.7);
        x += Math.cos(a) * rand(10, 24);
        y += Math.sin(a) * rand(10, 24);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
    }
  });
  const crackPlane = mesh(new THREE.PlaneGeometry(4, 4), standard({ map: texture(cracks), transparent: true, depthWrite: false }));
  crackPlane.position.set(0, HOLE_Y, 0.004);
  crackPlane.castShadow = false;

  mesh(new THREE.BoxGeometry(16, 0.55, 0.14), standard({ color: '#f3efe6', roughness: 0.4 })).position.set(0, -2.55, 0.07);
  const floor = mesh(new THREE.PlaneGeometry(16, 6), standard({ map: texture(grain, { repeat: 3 }), color: '#9a7a62', roughness: 0.6 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -2.82, 3);
  return { cracks: crackPlane, paint };
}

// ---------- the three tools ----------

// Pushes each point of a shape in or out a little so it looks natural.
function roughen(geometry, amount, frequency) {
  const p = geometry.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * frequency) * Math.sin(v.y * frequency * 1.3) * Math.sin(v.z * frequency * 0.8);
    v.multiplyScalar(1 + n * amount);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

const mudMaterial = new THREE.MeshPhysicalMaterial({ color: '#e4ddcc', roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2 });

const TOOLS = {
  // A steel mud pan heaped with joint compound.
  mud() {
    const g = new THREE.Group();
    const pan = new THREE.CylinderGeometry(0.62, 0.42, 0.5, 4, 1);
    pan.rotateY(Math.PI / 4);
    pan.scale(1.35, 1, 0.8);
    mesh(pan, standard({ color: '#aeb6bd', metalness: 0.9, roughness: 0.3, flatShading: true }), g).position.y = -0.22;
    const heap = roughen(new THREE.SphereGeometry(0.5, 48, 32), 0.16, 9);
    heap.scale(1.12, 0.62, 0.66);
    mesh(heap, mudMaterial, g).position.y = 0.06;
    return g;
  },
  // A roll of joint tape.
  tape() {
    const g = new THREE.Group();
    const profile = [[0.3, -0.19], [0.64, -0.19], [0.68, -0.15], [0.68, 0.15], [0.64, 0.19], [0.3, 0.19], [0.3, -0.19]];
    const roll = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 64);
    const rings = speckle(256, '#e8c877', 900, [1, 3], 'rgba(255,255,255,.4)', 'rgba(120,80,20,.3)');
    const body = mesh(roll, standard({ map: texture(rings), roughness: 0.55 }), g);
    body.rotation.x = Math.PI / 2;
    const cardboard = mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.4, 48, 1, true), standard({ color: '#8a6238', roughness: 0.9, side: THREE.DoubleSide }), g);
    cardboard.rotation.x = Math.PI / 2;
    const tail = mesh(new THREE.BoxGeometry(0.7, 0.025, 0.37), body.material, g);
    tail.position.set(0.34, -0.67, 0);
    return g;
  },
  sponge() {
    const g = new THREE.Group();
    const block = (height, depth, material, z) => {
      const geo = new THREE.BoxGeometry(1.3, height, depth, 24, 16, 8);
      const p = geo.attributes.position;
      const v = new THREE.Vector3();
      const inner = new THREE.Vector3(0.65 - 0.14, height / 2 - 0.14, Math.max(depth / 2 - 0.1, 0));
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        const c = v.clone().clamp(inner.clone().negate(), inner);
        v.sub(c).clampLength(0, 0.13).add(c);
        p.setXYZ(i, v.x, v.y, v.z);
      }
      geo.computeVertexNormals();
      mesh(geo, material, g).position.z = z;
    };
    const pores = speckle(256, '#f2bd35', 420, [2, 9], 'rgba(150,95,0,.9)', 'rgba(120,75,0,.7)');
    block(0.85, 0.42, standard({ map: texture(pores), normalMap: texture(normalFrom(pores, 3), { color: false }), roughness: 0.95 }), 0);
    const scrub = speckle(128, '#2f8f5b', 900, [1, 3], 'rgba(160,255,190,.5)', 'rgba(0,40,10,.6)');
    block(0.85, 0.14, standard({ map: texture(scrub), roughness: 1 }), -0.26);
    return g;
  },
};

// Pictures of the three tools for the buttons.
function makeIcons() {
  const icons = {};
  renderer.setPixelRatio(1);
  renderer.setSize(220, 220, false);
  for (const [name, build] of Object.entries(TOOLS)) {
    const studio = new THREE.Scene();
    lights(studio);
    const tool = build();
    tool.rotation.set(0.35, -0.45, name === 'sponge' ? 0.12 : 0);
    studio.add(tool);
    const view = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
    view.position.set(0, name === 'mud' ? -0.05 : 0, name === 'tape' ? 3.3 : 2.8);
    renderer.render(studio, view);
    icons[name] = renderer.domElement.toDataURL('image/png');
    remove(tool);
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  return icons;
}

// ---------- marks left on the wall ----------

const marks = new THREE.Group();
scene.add(marks);

// A flat patch of something stuck to the wall, painted on a canvas.
function decal(size, draw, material, x, y, z) {
  const color = canvas(512, 512, () => {});
  const height = canvas(256, 256, (ctx) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 256, 256);
  });
  draw(color.getContext('2d'), height.getContext('2d'));
  const map = texture(color);
  const m = mesh(
    new THREE.PlaneGeometry(size, size),
    new material.constructor().copy(material),
    marks,
  );
  Object.assign(m.material, { map, normalMap: texture(normalFrom(height, 7), { color: false }), transparent: true, alphaTest: 0.03 });
  m.material.color.set('#ffffff');
  m.position.set(x, y, z);
  m.castShadow = false;
  return { mesh: m, color, map };
}

function splat(x, y, z = 0.03) {
  return decal(3.1, (ctx, bump) => {
    const blob = (bx, by, r) => {
      dot(ctx, bx, by, r, '#e9e2d0');
      softDot(bump, bx / 2, by / 2, r / 2, 'rgba(255,255,255,.55)', 'rgba(255,255,255,0)');
    };
    for (let i = 0; i < 46; i++) {
      const a = rand(0, Math.PI * 2);
      const d = rand(0, 105);
      blob(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, rand(32, 66));
    }
    // A tapered run of mud from one point to another.
    const run = (x1, y1, x2, y2, r1, r2) => {
      for (let t = 0; t <= 1; t += 0.04) {
        const r = r1 + (r2 - r1) * t;
        dot(ctx, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, r, '#e9e2d0');
        softDot(bump, (x1 + (x2 - x1) * t) / 2, (y1 + (y2 - y1) * t) / 2, r / 2, 'rgba(255,255,255,.2)', 'rgba(255,255,255,0)');
      }
    };
    for (let i = 0; i < 14; i++) {
      const a = rand(0, Math.PI * 2);
      const far = rand(160, 215);
      run(256 + Math.cos(a) * 100, 256 + Math.sin(a) * 100, 256 + Math.cos(a) * far, 256 + Math.sin(a) * far, rand(14, 24), 6);
      blob(256 + Math.cos(a) * (far + 12), 256 + Math.sin(a) * (far + 12), rand(4, 10));
    }
    for (let i = 0; i < 4; i++) {
      const dx = rand(180, 330);
      const end = rand(400, 470);
      run(dx, 300, dx + rand(-5, 5), end, 17, 8);
      blob(dx, end, 12);
    }
  }, mudMaterial, x, y, z);
}

// One strip of tape with torn ends, unrolled from the left.
function strip(x, y, angle, z) {
  const paper = canvas(512, 96, (ctx) => {
    ctx.fillStyle = '#e9cd84';
    ctx.beginPath();
    ctx.moveTo(rand(0, 14), 0);
    ctx.lineTo(512 - rand(0, 14), 0);
    for (let y2 = 12; y2 <= 96; y2 += 12) ctx.lineTo(512 - rand(0, 22), y2);
    ctx.lineTo(rand(0, 14), 96);
    for (let y2 = 84; y2 >= 0; y2 -= 12) ctx.lineTo(rand(0, 22), y2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 900; i++) dot(ctx, rand(0, 512), rand(0, 96), rand(0.5, 2), 'rgba(130,90,30,.25)');
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    ctx.fillRect(0, 14, 512, 10);
  });
  const geo = new THREE.PlaneGeometry(2.9, 0.52);
  geo.translate(1.45, 0, 0);
  const m = mesh(geo, standard({ map: texture(paper), transparent: true, alphaTest: 0.5, roughness: 0.4 }), marks);
  m.position.set(x - Math.cos(angle) * 1.45, y - Math.sin(angle) * 1.45, z);
  m.rotation.z = angle;
  m.scale.x = 0.001;
  return m;
}

// ---------- animation ----------

const tweens = new Set();
let shake = 0;

// Calls step(progress) each frame from 0 to 1.
function tween(ms, step) {
  // With 3D lost, no more frames are drawn, so finish at once.
  if (reducedMotion() || !window.PatchWall) {
    step(1);
    return Promise.resolve();
  }
  return new Promise((done) => tweens.add({ start: performance.now(), ms, step, done }));
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let debris = [];
function burst(x, y, color, count) {
  if (reducedMotion()) return;
  const material = standard({ color, roughness: 0.5 });
  for (let i = 0; i < count; i++) {
    const m = mesh(new THREE.IcosahedronGeometry(rand(0.025, 0.09), 0), material);
    m.position.set(x, y, 0.15);
    const a = rand(0, Math.PI * 2);
    const speed = rand(1, 4.5);
    debris.push({ mesh: m, v: new THREE.Vector3(Math.cos(a) * speed, Math.sin(a) * speed + 1.5, rand(0.3, 2)), life: rand(0.6, 1.2) });
  }
}

function impact(x, y, color, strength = 0.14) {
  shake = reducedMotion() ? 0 : strength;
  burst(x, y, color, 34);
  if (navigator.vibrate) navigator.vibrate(40);
}

const COLORS = { mud: '#e4ddcc', tape: '#e9cd84', sponge: '#f2bd35' };

// Flies a tool from in front of the camera to a spot on the wall.
async function throwTool(name, fromX, fromY, toX, toY) {
  const tool = TOOLS[name]();
  marks.add(tool);
  const spin = fromX < 0 ? -1 : 1;
  await tween(520, (t) => {
    tool.position.set(
      THREE.MathUtils.lerp(fromX, toX, t),
      THREE.MathUtils.lerp(fromY, toY, t) + Math.sin(t * Math.PI) * 0.9,
      THREE.MathUtils.lerp(5.5, 0.35, t * t),
    );
    tool.rotation.set(t * 5 * spin, t * 4, t * 6 * spin);
  });
  return tool;
}

// Takes something off the wall and frees its graphics memory.
function remove(object) {
  object.removeFromParent();
  object.traverse(({ geometry, material }) => {
    geometry?.dispose();
    for (const m of [material].flat()) {
      if (!m || m === mudMaterial) continue;
      m.map?.dispose();
      m.normalMap?.dispose();
      m.dispose();
    }
  });
}

async function fall(tool) {
  const { x, y } = tool.position;
  await tween(500, (t) => {
    tool.position.set(x, y - 4.5 * t * t, 0.35 + t);
    tool.rotation.z += 0.04;
  });
  remove(tool);
}

// What each pick does when it lands: leaves its own mark on the wall.
const LAND = {
  async mud(tool, x, y, z) {
    remove(tool);
    sound('mud');
    impact(x, y, COLORS.mud);
    const mark = splat(x, y, z);
    await tween(220, (t) => mark.mesh.scale.setScalar(0.35 + 0.65 * (1 - (1 - t) ** 3)));
    return mark;
  },
  async tape(tool, x, y, z) {
    sound('tape');
    const strips = [strip(x, y, 0.62, z), strip(x, y, -0.55, z + 0.015), strip(x, y, 0.05, z + 0.03)];
    for (const s of strips) {
      const dx = Math.cos(s.rotation.z) * 2.9;
      const dy = Math.sin(s.rotation.z) * 2.9;
      await tween(130, (t) => {
        s.scale.x = Math.max(t, 0.001);
        tool.position.set(s.position.x + dx * t, s.position.y + dy * t, 0.5);
        tool.rotation.set(0, 0, -t * 8);
      });
    }
    impact(x, y, COLORS.tape, 0.08);
    fall(tool);
    return null;
  },
  async sponge(tool, x, y, z) {
    sound('mud');
    impact(x, y, COLORS.sponge, 0.1);
    tool.position.set(x, y, z + 0.3);
    tool.rotation.set(0, 0, 0.2);
    await tween(200, (t) => tool.scale.set(1 + Math.sin(t * Math.PI) * 0.3, 1 - Math.sin(t * Math.PI) * 0.25, 1));
    return null;
  },
};

// The sponge scrubs back and forth, rubbing the mud off as it goes.
async function wipe(tool, mark, x, y) {
  sound('sponge');
  const ctx = mark.color.getContext('2d');
  const size = mark.mesh.geometry.parameters.width;
  ctx.globalCompositeOperation = 'destination-out';
  tool.rotation.set(0, 0, 0);
  let done = 0;
  await tween(1100, (t) => {
    // Rub out every point of the path since the last frame, however slow it was.
    for (; done <= t; done += 0.004) {
      const sx = Math.sin(done * Math.PI * 7) * 1.35;
      const sy = 1.2 - done * 2.7;
      softDot(ctx, 256 + (sx / size) * 512, 256 - (sy / size) * 512, 100, 'rgba(0,0,0,1)', 'rgba(0,0,0,0)');
      tool.position.set(x + sx, y + sy, 0.45);
    }
    mark.map.needsUpdate = true;
    tool.rotation.z = Math.sin(t * 40) * 0.2;
  });
  mark.mesh.visible = false;
  burst(x, y - 1, '#bfe3ff', 26);
  await fall(tool);
}

function reset() {
  for (const child of [...marks.children]) remove(child);
  for (const piece of debris) remove(piece.mesh);
  debris = [];
  room.cracks.visible = true;
}

async function run({ you, opponent, result }) {
  reset();
  sound('whoosh');
  const y = HOLE_Y;
  if (result === 'tie') {
    const [a, b] = await Promise.all([
      throwTool(you, -2.5, -2.5, -0.95, y),
      throwTool(opponent, 2.5, 2.8, 0.95, y),
    ]);
    sound('stamp');
    impact(0, y, COLORS[you]);
    await Promise.all([fall(a), fall(b)]);
    return;
  }

  const winner = result === 'win' ? you : opponent;
  const loser = result === 'win' ? opponent : you;
  const from = { you: [-2.5, -2.5], opponent: [2.5, 2.8] };
  const [first, second] = result === 'win' ? ['opponent', 'you'] : ['you', 'opponent'];

  // The losing pick lands first, then the winning one deals with it.
  const losing = await throwTool(loser, ...from[first], 0, y);
  const mark = await LAND[loser](losing, 0, y, 0.03);
  await wait(reducedMotion() ? 700 : 450);
  sound('whoosh');
  const winning = await throwTool(winner, ...from[second], 0, y);
  if (winner === 'sponge') await wipe(winning, mark, 0, y);
  else {
    await LAND[winner](winning, 0, y, 0.09);
    if (loser === 'sponge') {
      // Taped flat against the wall.
      await tween(300, (t) => losing.scale.set(1 + 0.15 * t, 1 - 0.3 * t, 1 - 0.7 * t));
      losing.position.z = 0;
    }
  }
}

// Winning patches, paints and stamps the wall. Losing brings the dust down.
async function finale(winner) {
  reset();
  if (winner !== 'you') {
    sound('loss');
    shake = reducedMotion() ? 0 : 0.18;
    burst(0, 0.8, '#ded9cc', 60);
    await wait(reducedMotion() ? 0 : 900);
    return;
  }

  const patchShape = new THREE.Shape(outline.map((p) => new THREE.Vector2(p.x * 1.08, (p.y - HOLE_Y) * 1.08)));
  const patch = mesh(new THREE.ShapeGeometry(patchShape), mudMaterial, marks);
  patch.position.set(0, HOLE_Y, 0.012);
  sound('mud');
  impact(0, HOLE_Y, COLORS.mud);
  await tween(350, (t) => patch.scale.setScalar(Math.max(t, 0.01)));

  sound('sponge');
  const fresh = canvas(512, 512, () => {});
  const ctx = fresh.getContext('2d');
  const freshMap = texture(fresh);
  const coat = mesh(new THREE.PlaneGeometry(3.6, 3.6), standard({ map: freshMap, transparent: true, roughness: 0.82 }), marks);
  coat.position.set(0, HOLE_Y, 0.02);
  const pattern = ctx.createPattern(room.paint, 'repeat');
  let done = 0;
  await tween(900, (t) => {
    for (; done <= t; done += 0.005) {
      softDot(ctx, 256 + Math.sin(done * Math.PI * 6) * 170, 70 + done * 370, 90, 'rgba(0,0,0,.6)', 'rgba(0,0,0,0)');
    }
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, 512, 512);
    ctx.globalCompositeOperation = 'source-over';
    freshMap.needsUpdate = true;
  });
  room.cracks.visible = false;

  const logo = await new THREE.TextureLoader().loadAsync('assets/logo.png').catch(() => null);
  if (logo) {
    logo.colorSpace = THREE.SRGBColorSpace;
    const stamp = mesh(new THREE.PlaneGeometry(3.2, 3.2 * (223 / 482)), new THREE.MeshBasicMaterial({ map: logo, transparent: true, alphaTest: 0.05, toneMapped: false }), marks);
    await tween(280, (t) => stamp.position.set(0, HOLE_Y, 0.05 + 6 * (1 - t) ** 2));
    sound('stamp');
    impact(0, HOLE_Y, '#ff6600', 0.25);
  }
  sound('win');
  burst(-1.4, 1.6, '#ff6600', 40);
  burst(1.4, 1.6, '#2a1fd0', 40);
  await wait(reducedMotion() ? 0 : 900);
}

function resize() {
  const { clientWidth: w, clientHeight: h } = stage;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // Keep the whole impact area in view on narrow screens.
  camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.max(2.9, 2.2 / camera.aspect) / CAMERA_Z));
  camera.updateProjectionMatrix();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  for (const t of tweens) {
    const p = Math.min(Math.max((now - t.start) / t.ms, 0), 1);
    t.step(p);
    if (p === 1) {
      tweens.delete(t);
      t.done();
    }
  }
  debris = debris.filter((piece) => {
    piece.life -= dt;
    piece.v.y -= 9 * dt;
    piece.mesh.position.addScaledVector(piece.v, dt);
    piece.mesh.rotation.x += dt * 8;
    if (piece.life > 0) return true;
    remove(piece.mesh);
    return false;
  });
  const sway = reducedMotion() ? 0 : Math.sin(now / 2600) * 0.22;
  shake *= 0.88;
  camera.position.set(sway + rand(-shake, shake), 0.1 + rand(-shake, shake), CAMERA_Z);
  camera.lookAt(0, -0.15, 0);
  renderer.render(scene, camera);
}

const room = buildRoom();
const icons = makeIcons();
stage.hidden = false;
stage.append(renderer.domElement);
new ResizeObserver(resize).observe(stage);
resize();
renderer.setAnimationLoop(frame);

renderer.domElement.addEventListener('webglcontextlost', () => {
  // Fall back to the flat icons for the rest of the visit.
  stage.hidden = true;
  window.PatchWall = null;
  renderer.setAnimationLoop(null);
  for (const t of tweens) t.done();
  tweens.clear();
});

window.PatchWall = { icons, run, finale, reset };
window.dispatchEvent(new Event('wall-ready'));
