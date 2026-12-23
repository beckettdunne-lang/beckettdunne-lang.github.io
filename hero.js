// Grade Book homepage hero: the signed-out page drawn as thick frosted-glass shards with three.js.
// index.html loads this only on the welcome screen, when WebGL2 works and the visitor hasn't asked
// for reduced motion. Everyone else sees the plain welcome screen in index.html.
// All text is drawn in code. three.js 0.169.0 and Inter come from /vendor (see the import map in index.html).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const DEG = Math.PI / 180, TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const easeInCubic = t => t * t * t;
const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
const rand = (a, b) => a + Math.random() * (b - a);
const FONT = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

// White and blue theme.
const INK = '#0d1730', INK_RGB = '13,23,48', BLUE = '#007aff', BLUE_HOT = '#0058d6';
const GLASS = 0xe6edf8, KEY = 0xeaf1ff, GLOW = [0.18, 0.42, 1.0];
const T_FLY = 0.72;
// Seconds. A test can set window.__gbhClock to step time frame by frame when recording.
const clock = () => (typeof window.__gbhClock === 'function' ? window.__gbhClock() : performance.now()) / 1000;

// Inter's vertical metrics, used to line DOM text up with the text drawn on the glass.
const ASC = 0.969, DESC = 0.242;
const topFor = (baseline, size, lh) => baseline - ((lh - (ASC + DESC) * size) / 2 + ASC * size);

const COPY = {
  eyebrow: 'GRADE TRACKER FOR STUDENTS',
  head: ['Your grades,', 'in one place.'],
  sub: ['Track every class, see your GPA, and find the score you need on the final.'],
  cta: 'Create an account', more: 'See how it works →',
  foot: '© Grade Book',
};
const FEATURES = [
  ['Track every class', 'Use category weights or points, the way your teacher grades.'],
  ['See your GPA', 'Plus a chart of how each grade has changed over the semester.'],
  ['Plan for the final', 'See the score you need on the final for each letter grade.', ['Try the free final exam calculator', '/final-exam-calculator.html']],
  ['Try what-if scores', 'Check how a test could change your grade before you get it back.'],
  ['Use it anywhere', 'Your grades save to your account, so they show up on your phone and your computer. Only you can see them.'],
];
const PRICE = "Try it free for 1 day, no card needed. After that, Grade Book costs $5, paid once. There's no subscription and no monthly fee, and you're never charged automatically.";

// The cut pattern, in panel coordinates (x right, y down), measured from the reference.
const PATTERN = {
  fixed: { TL: [0, 0], TR: [1, 0], BL: [0, 1], BR: [1, 1] },
  top: { tAB: 0.22, tBC: 0.515, tCE: 0.84 },
  bottom: { bAD: 0.34, bDE: 0.865 },
  joint: { J0: [0.385, 0.72], J1: [0.48, 0.62], J2: [0.716, 0.49] },
  cells: {
    A: ['TL', 'tAB', 'J0', 'bAD', 'BL'],
    B: ['tAB', 'tBC', 'J1', 'J0'],
    C: ['tBC', 'tCE', 'J2', 'J1'],
    D: ['J0', 'J1', 'J2', 'bDE', 'bAD'],
    E: ['tCE', 'TR', 'BR', 'bDE', 'J2'],
  },
};

const CSS = `
.gbh{position:fixed;inset:0;z-index:60;background:#e9eff8;overflow:hidden;font-family:${FONT};color:${INK};-webkit-font-smoothing:antialiased}
.gbh canvas.gl{position:absolute;inset:0;width:100%;height:100%;display:block}
.gbh-layer{position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none}
.gbh-layer>*,.gbh-layer nav>*{position:absolute}
.gbh-layer *{margin:0;padding:0;white-space:pre;color:transparent;pointer-events:auto;font-family:inherit;background:none;border:0;text-decoration:none;-webkit-tap-highlight-color:transparent}
.gbh-layer ::selection,.gbh-layer::selection{background:rgba(0,122,255,.28);color:transparent}
.gbh-layer button,.gbh-layer a{cursor:pointer;user-select:none;-webkit-user-select:none}
.gbh-layer :focus-visible{outline:2px solid ${BLUE};outline-offset:3px;border-radius:6px}
.gbh-defs{position:absolute;inset:0;overflow-y:auto;opacity:0;visibility:hidden}
.gbh-col{position:absolute;left:32.4vw;width:33.9vw;top:calc(35.9vh - .964 * max(1.36vw,22px));padding-bottom:64px}
.gbh-col h2{font-weight:650;font-size:max(1.36vw,22px);line-height:1.2;letter-spacing:-.022em;margin:0;color:${INK}}
.gbh-col p{font-size:max(.73vw,14px);line-height:1.72;margin:max(1.05vw,14px) 0 0;color:rgba(${INK_RGB},.6)}
.gbh-col p b{color:${INK};font-weight:600}
.gbh-col a{color:${BLUE};font-weight:600;text-decoration:none}
.gbh-col a:hover{text-decoration:underline}
.gbh-col .acts{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:max(1.6vw,20px)}
.gbh-col .acts button{font:600 max(.8vw,15px)/1 ${FONT};cursor:pointer;border:0;border-radius:6px}
.gbh-col .gbh-pill{background:${BLUE};color:#fff;padding:12px 18px}
.gbh-col .gbh-pill:hover{background:${BLUE_HOT}}
.gbh-col .gbh-ghost{background:none;color:${BLUE};padding:12px 4px}
.gbh-col .gbh-ghost:hover{text-decoration:underline}
.gbh-back{position:absolute;left:0;top:0;transform:translate(-50%,-50%);font:500 max(.66vw,13px)/1 ${FONT};color:${INK};background:none;border:0;padding:14px 22px;cursor:pointer;opacity:0;visibility:hidden;transition:color .15s}

.gbh-back:hover{color:${BLUE}}
.gbh :focus-visible{outline:2px solid ${BLUE};outline-offset:3px;border-radius:6px}
@media (max-width:899px){
  .gbh-col{left:8vw;width:84vw;top:132px}
  .gbh-col h2{font-size:24px}.gbh-col p{font-size:15px;margin-top:14px}
}`;

async function loadFont() {
  try {
    const f = new FontFace('Inter', "url(/vendor/fonts/inter-latin-wght-5.3.2.woff2) format('woff2')", { weight: '100 900', style: 'normal' });
    document.fonts.add(await f.load());
  } catch (e) { /* the system font is fine */ }
}

// ---------- geometry helpers (2D, world units) ----------
function area(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; }
function ccw(p) { return area(p) < 0 ? p.slice().reverse() : p; }
function inset(p, d) {
  const n = p.length, L = [];
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    L.push({ x: a[0] - dy / l * d, y: a[1] + dx / l * d, dx: dx / l, dy: dy / l });
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const l1 = L[(i + n - 1) % n], l2 = L[i], den = l1.dx * l2.dy - l1.dy * l2.dx;
    if (Math.abs(den) < 1e-6) { out.push([l2.x, l2.y]); continue; }
    const t = ((l2.x - l1.x) * l2.dy - (l2.y - l1.y) * l2.dx) / den;
    out.push([l1.x + l1.dx * t, l1.y + l1.dy * t]);
  }
  return out;
}
function roundedShape(p, r) {
  const n = p.length, cuts = [];
  for (let i = 0; i < n; i++) {
    const v = p[i], a = p[(i + n - 1) % n], b = p[(i + 1) % n];
    const ax = a[0] - v[0], ay = a[1] - v[1], bx = b[0] - v[0], by = b[1] - v[1];
    const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1;
    const th = Math.acos(clamp((ax * bx + ay * by) / (la * lb), -1, 1));
    const c = Math.min(r / Math.max(Math.tan(th / 2), 1e-3), la * 0.45, lb * 0.45);
    cuts.push([[v[0] + ax / la * c, v[1] + ay / la * c], v, [v[0] + bx / lb * c, v[1] + by / lb * c]]);
  }
  const s = new THREE.Shape();
  s.moveTo(cuts[0][2][0], cuts[0][2][1]);
  for (let i = 1; i <= n; i++) { const k = cuts[i % n]; s.lineTo(k[0][0], k[0][1]); s.quadraticCurveTo(k[1][0], k[1][1], k[2][0], k[2][1]); }
  return s;
}

// CSS matrix3d that maps a w×h box onto four screen points (homography).
function adj(m) { return [m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4], m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5], m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3]]; }
function mm(a, b) { const c = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) s += a[3 * i + k] * b[3 * k + j]; c[3 * i + j] = s; } return c; }
function mv(m, v) { return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; }
function basis(q) { const m = [q[0][0], q[1][0], q[2][0], q[0][1], q[1][1], q[2][1], 1, 1, 1]; const v = mv(adj(m), [q[3][0], q[3][1], 1]); return mm(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]); }
function homography(w, h, dst) {
  const t = mm(basis(dst), adj(basis([[0, 0], [w, 0], [0, h], [w, h]])));
  for (let i = 0; i < 9; i++) t[i] /= t[8];
  return `matrix3d(${t[0]},${t[3]},0,${t[6]},${t[1]},${t[4]},0,${t[7]},0,0,1,0,${t[2]},${t[5]},0,${t[8]})`;
}

export async function createHero() {
  const probe = document.createElement('canvas');
  if (!probe.getContext('webgl2')) return null;
  await loadFont();

  // ---------- DOM ----------
  if (!document.getElementById('gbh-css')) { const st = document.createElement('style'); st.id = 'gbh-css'; st.textContent = CSS; document.head.appendChild(st); }
  const root = document.createElement('div'); root.className = 'gbh'; root.hidden = true;
  const canvas = document.createElement('canvas'); canvas.className = 'gl'; canvas.setAttribute('aria-hidden', 'true');
  const layer = document.createElement('div'); layer.className = 'gbh-layer';
  const defs = document.createElement('section'); defs.className = 'gbh-defs'; defs.setAttribute('aria-label', 'How Grade Book works');
  defs.innerHTML = `<div class="gbh-col"><h2 tabindex="-1">Grade Book, in five features.</h2>${FEATURES.map(([t, d, l]) => `<p><b>${t}</b> — ${d}${l ? ` <a href="${l[1]}">${l[0]}</a>` : ''}</p>`).join('')}<p id="gbh-price">${PRICE}</p><div class="acts"><button class="gbh-pill" data-act="auMode" data-v="up">Create an account</button><button class="gbh-ghost" data-act="auMode" data-v="in">Already have an account? Sign in</button></div></div>`;
  const back = document.createElement('button'); back.className = 'gbh-back'; back.type = 'button'; back.textContent = '← Back';
  root.append(canvas, layer, defs, back);
  document.body.appendChild(root);

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { root.remove(); return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const bgC = document.createElement('canvas'); bgC.width = 2; bgC.height = 256;
  { const c = bgC.getContext('2d'), gr = c.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#f7faff'); gr.addColorStop(0.55, '#e6eefa'); gr.addColorStop(1, '#d3e1f6'); c.fillStyle = gr; c.fillRect(0, 0, 2, 256); }
  const bgT = new THREE.CanvasTexture(bgC); bgT.colorSpace = THREE.SRGBColorSpace; scene.background = bgT;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.8;
  renderer.toneMappingExposure = 1.05;
  const key = new THREE.DirectionalLight(KEY, 0.9); key.position.set(-0.8, 1.1, 1.2); scene.add(key);
  const rim = new THREE.DirectionalLight(0x7fb0ff, 0.9); rim.position.set(1, -0.9, 0.6); scene.add(rim);
  // Point lights give the flat faces soft studio gradients: white from the top-left, blue from the bottom-right.
  const warm = new THREE.PointLight(0xffffff, 1, 0, 2), cool = new THREE.PointLight(0x6ea4ff, 1, 0, 2); scene.add(warm, cool);
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 20000);
  const slab = new THREE.Group(); scene.add(slab);

  // Shared cursor-glow uniforms, injected into the glass shader.
  const glowU = { uPtr: { value: new THREE.Vector3(0, 0, -1e5) }, uGlow: { value: 0 }, uR: { value: 300 }, uCol: { value: new THREE.Vector3(...GLOW) } };
  function glassMat(glow, irid) {
    const m = new THREE.MeshPhysicalMaterial({
      color: GLASS, roughness: 0.3, metalness: 0, clearcoat: 0.85, clearcoatRoughness: 0.08, specularIntensity: 0.7,
      iridescence: irid, iridescenceIOR: 1.3, iridescenceThicknessRange: [250, 650], envMapIntensity: 1,
      sheen: 0.6, sheenColor: 0x8fbaff, sheenRoughness: 0.35,
    });
    if (glow) {
      m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, glowU);
        sh.vertexShader = 'varying vec3 vGW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tvGW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = 'uniform vec3 uPtr; uniform float uGlow; uniform float uR; uniform vec3 uCol; varying vec3 vGW;\n' +
          sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\tfloat gbG; { float q = distance(vGW, uPtr) / uR; gbG = uGlow * exp(-1.6 * q * q); totalEmissiveRadiance += uCol * gbG * 0.35; }')
            .replace('#include <tonemapping_fragment>', '#include <tonemapping_fragment>\n\tgl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.74, 0.85, 1.0), clamp(gbG * 3.2, 0.0, 0.5));');
      };
      m.customProgramCacheKey = () => 'gbh-glass-glow';
    }
    return m;
  }

  // The page image: one canvas for the whole block (nav + panel), printed on every piece.
  const page = document.createElement('canvas'), pctx = page.getContext('2d');
  const tex = new THREE.CanvasTexture(page);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const printMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

  // ---------- pieces ----------
  const ids = ['nav', 'A', 'B', 'C', 'D', 'E'];
  const pieces = ids.map(id => {
    const group = new THREE.Group();
    const mat = glassMat(true, 0.55);
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
    const print = new THREE.Mesh(new THREE.BufferGeometry(), printMat);
    print.renderOrder = 2; mesh.userData.piece = id;
    group.add(mesh, print); slab.add(group);
    return { id, nav: id === 'nav', group, mesh, print, mat, cx: 0, cy: 0, hw: 1, hh: 1,
      z: 0, vz: 0, rx: 0, vrx: 0, ry: 0, vry: 0, hov: 0, f: 0, fly: null };
  });
  const cells = pieces.filter(p => !p.nav);

  // The "← Back" sliver.
  const sliverMat = glassMat(false, 0.35);
  const sliver = new THREE.Group(), sliverMesh = new THREE.Mesh(new THREE.BufferGeometry(), sliverMat);
  sliver.add(sliverMesh); sliver.visible = false; scene.add(sliver);
  const sl = { s: 0, rx: 0, ry: 0, cx: 0, cy: 0, hw: 1, hh: 1 };

  // Slow drift for each point of the pattern.
  const drift = {};
  for (const k of [...Object.keys(PATTERN.top), ...Object.keys(PATTERN.bottom), ...Object.keys(PATTERN.joint)])
    drift[k] = { px: rand(10, 20), py: rand(10, 20), fx: rand(0, TAU), fy: rand(0, TAU) };

  // ---------- state ----------
  let W = 1, H = 1, L = null, hot = null, hotPiece = null, state = 'hidden', t0 = 0, last = 0, raf = 0, rebuildAt = 0, needLayout = true, visible = false;
  const ptr = { cx: -1, cy: -1, in: false, tx: 0, ty: 0, glow: 0, push: 0, pu: 0.5, pv: 0.5, local: new THREE.Vector3(), world: new THREE.Vector3() };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), inv = new THREE.Matrix4(), tmpV = new THREE.Vector3();
  const qTip = new THREE.Quaternion(), qFly = new THREE.Quaternion(), eul = new THREE.Euler();

  function layout() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.position.set(0, 0, (H / 2) / Math.tan(15 * DEG)); camera.near = 10; camera.far = camera.position.z * 4; camera.updateProjectionMatrix();
    const phone = W < 700;
    const mx = phone ? 16 : W * 0.055, my = phone ? 16 : H * 0.085;
    const bw = W - 2 * mx, bh = H - 2 * my;
    const S = Math.max(bw / 1730, 0.42);
    const navH = phone ? Math.min(bh * 0.108, 60) : bh * 0.108;
    const portrait = H > W;
    const g = { bw, bh, S, navH, panelTop: bh / 2 - navH - 14, panelH: bh - navH - 14, left: -bw / 2, top: bh / 2, bottom: -bh / 2, portrait, phone,
      radius: 20 * S, depth: 13 * S, bevel: 2.6 * S, gap: 14 * S };
    g.faceZ = g.depth + g.bevel;
    glowU.uR.value = 300 * S;
    const R = Math.max(W, H);
    // Far to the sides, so their reflections fall off screen and only the soft falloff shows.
    const D = camera.position.z;
    warm.position.set(-1.25 * W, 0.9 * H, 0.55 * D); warm.decay = 2; warm.intensity = 2.2 * warm.position.lengthSq();
    cool.position.set(1.3 * W, -1.0 * H, 0.45 * D); cool.decay = 2; cool.intensity = 0.9 * cool.position.lengthSq();
    L = g;
    textLayout();
    drawPage();
    buildDom();
    buildNav();
    rebuildCells(clock());
    buildSliver();
    needLayout = false;
  }

  // ---------- text layout (block coordinates: x right, y down, px) ----------
  function measure(text, size, weight, track) {
    pctx.font = `${weight} ${size}px ${FONT}`;
    if ('letterSpacing' in pctx) { pctx.letterSpacing = `${track * size}px`; return pctx.measureText(text).width; }
    return pctx.measureText(text).width + track * size * text.length;
  }
  function wrap(lines, size, weight, maxW) {
    const out = [];
    for (const line of lines) {
      let cur = '';
      for (const w of line.split(' ')) { const t = cur ? cur + ' ' + w : w; if (cur && measure(t, size, weight, 0) > maxW) { out.push(cur); cur = w; } else cur = t; }
      if (cur) out.push(cur);
    }
    return out;
  }
  function textLayout() {
    const g = L, S = g.S, bw = g.bw, items = [];
    // Nav.
    const pad = Math.max(30 * S, 16), nh = g.navH, m = nh * 0.34;
    items.push({ kind: 'mark', x: pad, y: (nh - m) / 2, w: m, h: m });
    const ns = Math.max(18 * S, 15);
    items.push({ kind: 'text', id: 'brand', text: 'Grade Book', x: pad + m + Math.max(12 * S, 9), base: nh / 2 + ns * 0.36, size: ns, weight: 600, track: -0.01, color: INK, tag: 'span' });
    const ls = Math.max(15 * S, 13.5), base = nh / 2 + ls * 0.36;
    const signW = measure('Sign in', ls, 600, 0);
    items.push({ kind: 'link', id: 'signin', text: 'Sign in', x: bw - pad - signW, base, size: ls, weight: 600, track: 0, color: BLUE, act: 'auMode', v: 'in' });
    if (bw >= 760) {
      const links = [['Features', 'features'], ['Calculator', 'calc'], ['Pricing', 'pricing']], gapL = Math.max(40 * S, 26);
      const ws = links.map(([t]) => measure(t, ls, 500, 0)), total = ws.reduce((a, b) => a + b, 0) + gapL * (links.length - 1);
      let x = (bw - total) / 2;
      links.forEach(([t, id], i) => { items.push({ kind: 'link', id, text: t, x, base, size: ls, weight: 500, track: 0, color: `rgba(${INK_RGB},.6)`, hotColor: INK }); x += ws[i] + gapL; });
    }
    // Panel.
    const p0 = nh + 14, ph = g.panelH;
    const px = g.portrait ? Math.max(22, bw * 0.06) : bw * 0.055, maxW = bw - 2 * px;
    const es = Math.max(11 * S, 10.5);
    const eBase = p0 + (g.portrait ? 0.075 : 0.135) * ph;
    items.push({ kind: 'text', id: 'eyebrow', text: COPY.eyebrow, x: px, base: eBase, size: es, weight: 600, track: 0.2, color: 'rgba(0,92,214,.78)', tag: 'p' });
    let hs = g.portrait ? Math.min(0.14 * bw, 0.085 * ph) : Math.min(0.078 * bw, 0.2 * ph);
    while (hs > 20 && Math.max(...COPY.head.map(t => measure(t, hs, 500, -0.045))) > maxW) hs *= 0.95;
    const h1 = eBase + hs * 0.96 + Math.max(16 * S, 10), h2 = h1 + hs * 0.97;
    items.push({ kind: 'head', id: 'head', lines: COPY.head, x: px, base: h1, base2: h2, size: hs, weight: 500, track: -0.045, lh: 0.97 });
    const ss = Math.max(19 * S, 15);
    // Keep the sub inside the hero shard: wrap it short of the first cut (allowing for drift and push).
    const sBase = h2 + hs * 0.36 + ss * 1.1;
    let subW = maxW;
    if (!g.portrait) { const v = (sBase - ss - p0) / ph, cut = PATTERN.top.tAB + (PATTERN.joint.J0[0] - PATTERN.top.tAB) * (v / PATTERN.joint.J0[1]); subW = clamp((cut - 0.06) * bw - px, 240, maxW); }
    const subLines = wrap(COPY.sub, ss, 400, subW);
    items.push({ kind: 'para', id: 'sub', lines: subLines, x: px, base: sBase, size: ss, weight: 400, track: 0, lh: ss * 1.5, color: `rgba(${INK_RGB},.55)` });
    const lastSub = sBase + (subLines.length - 1) * ss * 1.5;
    const bs = Math.max(15 * S, 14), bh = Math.max(46 * S, 42), bpad = Math.max(22 * S, 18);
    const pillW = measure(COPY.cta, bs, 600, 0) + bpad * 2, pillY = lastSub + ss * 0.9 + Math.max(22 * S, 16);
    items.push({ kind: 'pill', id: 'cta', text: COPY.cta, x: px, y: pillY, w: pillW, h: bh, size: bs, act: 'auMode', v: 'up' });
    const moreW = measure(COPY.more, bs, 500, 0), sideBySide = px + pillW + 28 * S + moreW <= bw - px;
    const mX = sideBySide ? px + pillW + Math.max(28 * S, 18) : px, mBase = sideBySide ? pillY + bh / 2 + bs * 0.36 : pillY + bh + bs * 2;
    items.push({ kind: 'link', id: 'more', text: COPY.more, x: mX, base: mBase, size: bs, weight: 500, track: 0, color: `rgba(${INK_RGB},.82)`, hotColor: INK, underline: true });
    const fs = Math.max(11 * S, 11.5), fBase = p0 + ph - Math.max(30 * S, 18);
    items.push({ kind: 'text', id: 'foot', text: COPY.foot, x: px, base: fBase, size: fs, weight: 500, track: 0, color: `rgba(${INK_RGB},.4)`, tag: 'span' });
    const dotW = measure('  ·  ', fs, 500, 0), termsW = measure('Terms', fs, 500, 0);
    let fx = px + measure(COPY.foot, fs, 500, 0);
    items.push({ kind: 'text', id: 'dot1', text: '  ·  ', x: fx, base: fBase, size: fs, weight: 500, track: 0, color: `rgba(${INK_RGB},.4)`, tag: 'span' }); fx += dotW;
    items.push({ kind: 'link', id: 'terms', text: 'Terms', x: fx, base: fBase, size: fs, weight: 500, track: 0, color: `rgba(${INK_RGB},.4)`, hotColor: INK, href: 'terms.html' }); fx += termsW;
    items.push({ kind: 'text', id: 'dot2', text: '  ·  ', x: fx, base: fBase, size: fs, weight: 500, track: 0, color: `rgba(${INK_RGB},.4)`, tag: 'span' }); fx += dotW;
    items.push({ kind: 'link', id: 'privacy', text: 'Privacy', x: fx, base: fBase, size: fs, weight: 500, track: 0, color: `rgba(${INK_RGB},.4)`, hotColor: INK, href: 'privacy.html' });
    for (const it of items) if (it.id === 'calc') it.href = '/final-exam-calculator.html';
    L.items = items;
  }

  function fillSpaced(ctx, text, x, y, size, track) {
    if ('letterSpacing' in ctx) { ctx.letterSpacing = `${track * size}px`; ctx.fillText(text, x, y); return; }
    if (!track) { ctx.fillText(text, x, y); return; }
    for (const ch of text) { ctx.fillText(ch, x, y); x += ctx.measureText(ch).width + track * size; }
  }
  function drawPage() {
    const d = Math.min(Math.max(1.5, window.devicePixelRatio || 1), 2);
    page.width = Math.round(L.bw * d); page.height = Math.round(L.bh * d);
    redraw();
  }
  function redraw() {
    const d = page.width / L.bw, c = pctx;
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, L.bw, L.bh); c.textBaseline = 'alphabetic';
    for (const it of L.items) {
      const isHot = hot === it.id;
      if (it.kind === 'mark') {
        c.fillStyle = BLUE; c.beginPath(); c.roundRect(it.x, it.y, it.w, it.h, it.w * 0.26); c.fill();
        c.fillStyle = '#fff'; const bwid = it.w * 0.14, gap = it.w * 0.09, x0 = it.x + (it.w - (bwid * 3 + gap * 2)) / 2, yb = it.y + it.h * 0.76;
        [0.3, 0.46, 0.62].forEach((hh, i) => { c.beginPath(); c.roundRect(x0 + i * (bwid + gap), yb - it.h * hh, bwid, it.h * hh, bwid / 2); c.fill(); });
        continue;
      }
      if (it.kind === 'pill') {
        c.fillStyle = isHot ? BLUE_HOT : BLUE; c.beginPath(); c.roundRect(it.x, it.y, it.w, it.h, Math.max(6 * L.S, 6)); c.fill();
        c.fillStyle = '#fff'; c.font = `600 ${it.size}px ${FONT}`; fillSpaced(c, it.text, it.x + (it.w - measure(it.text, it.size, 600, 0)) / 2, it.y + it.h / 2 + it.size * 0.36, it.size, 0);
        continue;
      }
      c.font = `${it.weight} ${it.size}px ${FONT}`;
      if (it.kind === 'head') {
        const gr = c.createLinearGradient(0, it.base - it.size * 0.78, 0, it.base2 + it.size * 0.08);
        gr.addColorStop(0, '#0b1733'); gr.addColorStop(1, '#1f6fff'); c.fillStyle = gr;
        fillSpaced(c, it.lines[0], it.x, it.base, it.size, it.track); fillSpaced(c, it.lines[1], it.x, it.base2, it.size, it.track);
        continue;
      }
      if (it.kind === 'para') { c.fillStyle = it.color; it.lines.forEach((t, i) => fillSpaced(c, t, it.x, it.base + i * it.lh, it.size, 0)); continue; }
      c.fillStyle = isHot && it.hotColor ? it.hotColor : it.color;
      fillSpaced(c, it.text, it.x, it.base, it.size, it.track);
      if (it.underline && isHot) { const w = measure(it.text, it.size, it.weight, it.track); c.fillRect(it.x, it.base + it.size * 0.2, w, Math.max(1, it.size * 0.07)); }
    }
    tex.needsUpdate = true;
  }

  // ---------- the selectable DOM copy of the text ----------
  function buildDom() {
    layer.textContent = '';
    layer.style.width = L.bw + 'px'; layer.style.height = L.bh + 'px';
    const nav = document.createElement('nav'); nav.setAttribute('aria-label', 'Grade Book'); nav.style.cssText = 'position:absolute;inset:0;pointer-events:none';
    layer.appendChild(nav);
    const place = (el, it, lh) => {
      el.style.left = it.x + 'px'; el.style.top = topFor(it.base, it.size, lh) + 'px';
      el.style.font = `${it.weight} ${it.size}px/${lh}px ${FONT}`; el.style.letterSpacing = (it.track || 0) + 'em';
    };
    for (const it of L.items) {
      let el;
      if (it.kind === 'mark') continue;
      if (it.kind === 'head') {
        el = document.createElement('h1'); el.append(it.lines[0], document.createElement('br'), it.lines[1]);
        place(el, it, it.size * it.lh); layer.appendChild(el); continue;
      }
      if (it.kind === 'para') {
        el = document.createElement('p'); it.lines.forEach((t, i) => { if (i) el.append(document.createElement('br')); el.append(t); });
        place(el, it, it.lh); layer.appendChild(el); continue;
      }
      if (it.kind === 'pill') {
        el = document.createElement('button'); el.type = 'button'; el.textContent = it.text; el.dataset.act = it.act; el.dataset.v = it.v;
        el.style.cssText = `left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px;font:600 ${it.size}px/${it.h}px ${FONT};text-align:center;border-radius:6px`;
      } else if (it.kind === 'link') {
        if (it.href) { el = document.createElement('a'); el.href = it.href; }
        else { el = document.createElement('button'); el.type = 'button'; if (it.act) { el.dataset.act = it.act; el.dataset.v = it.v; } }
        const lh = it.size * 2.2; place(el, it, lh); el.style.padding = `0 ${it.size * 0.3}px`; el.style.marginLeft = `${-it.size * 0.3}px`;
      } else {
        el = document.createElement(it.tag || 'span'); el.textContent = it.text; place(el, it, it.size * 1.4);
      }
      if (it.kind === 'pill' || it.kind === 'link') {
        el.textContent = it.text; el.dataset.hot = it.id;
        el.addEventListener('pointerenter', () => setHot(it.id)); el.addEventListener('pointerleave', () => setHot(null));
        el.addEventListener('focus', () => setHot(it.id)); el.addEventListener('blur', () => setHot(null));
        if (it.id === 'more' || it.id === 'features') el.addEventListener('click', () => shatter(false));
        if (it.id === 'pricing') el.addEventListener('click', () => shatter(true));
      }
      (it.y < L.navH || it.base < L.navH ? nav : layer).appendChild(el);
    }
  }
  function setHot(id) { if (hot === id) return; hot = id; redraw(); }

  // ---------- building the glass ----------
  function buildPiece(pc, ptsWorld) {
    const g = L;
    const pts = inset(ccw(ptsWorld), g.gap / 2 + g.bevel);
    const shape = roundedShape(pts, g.radius);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, cx = 0, cy = 0;
    for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); cx += p[0]; cy += p[1]; }
    cx /= pts.length; cy /= pts.length;
    const eg = new THREE.ExtrudeGeometry(shape, { depth: g.depth, bevelEnabled: true, bevelThickness: g.bevel, bevelSize: g.bevel, bevelSegments: 3, curveSegments: 5 });
    eg.translate(-cx, -cy, 0);
    const sg = new THREE.ShapeGeometry(shape, 5), pos = sg.attributes.position, uv = sg.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - g.left) / g.bw, (pos.getY(i) - g.bottom) / g.bh);
    sg.translate(-cx, -cy, g.faceZ + 0.3);
    pc.mesh.geometry.dispose(); pc.print.geometry.dispose();
    pc.mesh.geometry = eg; pc.print.geometry = sg;
    pc.cx = cx; pc.cy = cy; pc.hw = Math.max(1, (x1 - x0) / 2); pc.hh = Math.max(1, (y1 - y0) / 2);
  }
  function buildNav() {
    const g = L, y1 = g.top, y0 = g.top - g.navH;
    buildPiece(pieces[0], [[g.left, y0], [g.left + g.bw, y0], [g.left + g.bw, y1], [g.left, y1]]);
  }
  function patternPoints(t) {
    const P = {}, pt = ptr.push, pu = ptr.pu, pv = ptr.pv;
    for (const [k, v] of Object.entries(PATTERN.fixed)) P[k] = v.slice();
    const push = (u, v, both) => {
      const dx = u - pu, dy = v - pv, d = Math.hypot(dx, dy);
      if (d >= 0.6 || d < 1e-4 || !pt) return [u, v];
      const a = 0.05 * (1 - d / 0.6) * pt;
      return [u + dx / d * a, both ? v + dy / d * a : v];
    };
    const edge = (k, u, v) => { const dr = drift[k]; let x = u + 0.03 * Math.sin(TAU * t / dr.px + dr.fx); [x] = push(x, v, false); P[k] = [clamp(x, 0.05, 0.95), v]; };
    for (const [k, u] of Object.entries(PATTERN.top)) edge(k, u, 0);
    for (const [k, u] of Object.entries(PATTERN.bottom)) edge(k, u, 1);
    for (const [k, [u, v]] of Object.entries(PATTERN.joint)) {
      const dr = drift[k];
      let x = u + 0.03 * Math.sin(TAU * t / dr.px + dr.fx), y = v + 0.05 * Math.sin(TAU * t / dr.py + dr.fy);
      [x, y] = push(x, y, true); P[k] = [clamp(x, 0.08, 0.92), clamp(y, 0.1, 0.9)];
    }
    return P;
  }
  // Portrait: the pattern is transposed so the hero shard is on top, and stretched so it holds
  // the headline, sub and buttons (the other four shards share the lower part).
  const PS = 0.22, PY = 0.56;
  const stretch = u => u < PS ? u / PS * PY : PY + (u - PS) / (1 - PS) * (1 - PY);
  const unstretch = y => y < PY ? y / PY * PS : PS + (y - PY) / (1 - PY) * (1 - PS);
  function toWorld(u, v) {
    const g = L, [x, y] = g.portrait ? [v, stretch(u)] : [u, v];
    return [g.left + x * g.bw, g.panelTop - y * g.panelH];
  }
  function rebuildCells(t) {
    const P = patternPoints(t);
    for (const pc of cells) buildPiece(pc, PATTERN.cells[pc.id].map(k => toWorld(P[k][0], P[k][1])));
  }

  // The back sliver, placed from viewport fractions (k = W/1918). On narrow screens it keeps a usable size.
  function sliverMap(fx, fy) {
    if (W >= 900) return [fx * W, fy * H];
    const RW = 1050, RH = 650, ox = 18 + 82 - 0.219 * RW, oy = 18 + 44 - 0.238 * RH;
    return [ox + fx * RW, oy + fy * RH];
  }
  function buildSliver() {
    const k = Math.max(W, 900) / 1918;
    const pts = [[0.147, 0.243], [0.252, 0.169], [0.287, 0.277], [0.151, 0.258]].map(([fx, fy]) => { const [x, y] = sliverMap(fx, fy); return [x - W / 2, H / 2 - y]; });
    const p = inset(ccw(pts), 2.2 * k);
    let cx = 0, cy = 0, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const q of p) { cx += q[0]; cy += q[1]; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    cx /= p.length; cy /= p.length;
    const eg = new THREE.ExtrudeGeometry(roundedShape(p, 7 * k), { depth: 11 * k, bevelEnabled: true, bevelThickness: 2.2 * k, bevelSize: 2.2 * k, bevelSegments: 3, curveSegments: 5 });
    eg.translate(-cx, -cy, 0);
    sliverMesh.geometry.dispose(); sliverMesh.geometry = eg;
    Object.assign(sl, { cx, cy, hw: (x1 - x0) / 2, hh: (y1 - y0) / 2 });
    sliver.position.set(cx, cy, 0);
    const [bx, by] = sliverMap(0.219, 0.238);
    back.style.left = bx + 'px'; back.style.top = by + 'px';
  }

  // ---------- flights (shatter, back, load) ----------
  function newFlights() {
    const R = Math.max(W, H);
    pieces.forEach(pc => {
      let dx = pc.cx, dy = pc.cy;
      if (pc.nav) { dx = rand(-0.3, 0.3) * L.bw; dy = L.bh; }
      const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const reach = (0.9 * R + Math.max(pc.hw, pc.hh)) / T_FLY * rand(1, 1.3);
      const axis = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-0.4, 0.4)).normalize();
      pc.fly = { v: new THREE.Vector3(dx * reach, dy * reach - rand(120, 320) * L.S, rand(420, 800) * L.S), axis, ang: rand(2.0, 3.6) * (Math.random() < 0.5 ? -1 : 1) };
    });
  }
  const G = () => -1600 * L.S;
  function flightOffset(pc, f, out) {
    const tt = f * T_FLY, v = pc.fly.v;
    return out.set(v.x * tt, v.y * tt + 0.5 * G() * tt * tt, v.z * tt);
  }

  function shatter(toPricing) {
    if (state !== 'main') return;
    newFlights(); state = 'out'; t0 = clock(); hot = null; redraw(); hotPiece = null; defsOpened = false; wantPricing = toPricing;
    layer.style.pointerEvents = 'none';
  }
  let defsOpened = false, wantPricing = false;
  function openDefs() {
    defsOpened = true; defs.style.visibility = 'visible'; defs.scrollTop = 0; back.style.visibility = 'visible';
    if (wantPricing) document.getElementById('gbh-price').scrollIntoView({ block: 'center' });
    const h = defs.querySelector('h2'); h && h.focus({ preventScroll: true });
  }
  let pendingBack = false;
  function goBack() {
    if (state === 'out') { pendingBack = true; return; }
    if (state !== 'defs') return;
    pendingBack = false;
    state = 'back'; t0 = clock();
  }
  back.addEventListener('click', goBack);
  back.addEventListener('pointerenter', () => { sl.hover = true; }); back.addEventListener('pointerleave', () => { sl.hover = false; });
  root.addEventListener('keydown', e => { if (e.key === 'Escape') goBack(); });

  // ---------- pointer ----------
  const onMove = e => { ptr.cx = e.clientX; ptr.cy = e.clientY; ptr.in = true; };
  const onLeave = e => { if (!e.relatedTarget) ptr.in = false; };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onMove, { passive: true });
  document.addEventListener('pointerout', onLeave);
  window.addEventListener('blur', () => { ptr.in = false; });
  window.addEventListener('resize', () => { needLayout = true; });

  // ---------- frame ----------
  function spring(o, key, vkey, target, dt) {
    const a = 170 * (target - o[key]) - 19 * o[vkey];
    o[vkey] += a * dt; o[key] += o[vkey] * dt;
  }
  function frame() {
    raf = visible ? requestAnimationFrame(frame) : 0;
    if (!visible) return;
    const now = clock(), dt = Math.min(0.05, Math.max(0.001, now - (last || now))); last = now;
    if (needLayout) layout();
    const g = L, t = now - t0;

    // Global tilt, smoothed over 0.3 s, easing back when the pointer leaves.
    const live = ptr.in && (state === 'main' || state === 'enter');
    const nx = live ? clamp(ptr.cx / W * 2 - 1, -1, 1) : 0, ny = live ? clamp(-(ptr.cy / H * 2 - 1), -1, 1) : 0;
    const k = 1 - Math.exp(-dt / 0.3);
    ptr.tx += (nx - ptr.tx) * k; ptr.ty += (ny - ptr.ty) * k;
    slab.rotation.set((-ptr.ty * 5.5 + 0.8) * DEG, (ptr.tx * 7 - 1.2) * DEG, 0);
    slab.updateMatrixWorld(true);

    // Where the pointer meets the slab's face.
    ndc.set(ptr.cx / W * 2 - 1, -(ptr.cy / H * 2 - 1));
    ray.setFromCamera(ndc, camera);
    inv.copy(slab.matrixWorld).invert();
    const o = ray.ray.origin.clone().applyMatrix4(inv), dirL = ray.ray.direction.clone().transformDirection(inv);
    const tp = (g.faceZ - o.z) / (dirL.z || 1e-6);
    ptr.local.copy(o).addScaledVector(dirL, tp);
    ptr.world.copy(ptr.local).applyMatrix4(slab.matrixWorld);
    const xN = (ptr.local.x - g.left) / g.bw, yN = (g.panelTop - ptr.local.y) / g.panelH;
    const [pu, pv] = g.portrait ? [unstretch(clamp(yN, 0, 1)), xN] : [xN, yN];
    const kp = 1 - Math.exp(-dt / 0.25);
    ptr.pu += (pu - ptr.pu) * kp; ptr.pv += (pv - ptr.pv) * kp;
    ptr.push += ((live ? 1 : 0) - ptr.push) * kp;
    ptr.glow += ((live ? 1 : 0) - ptr.glow) * kp;
    glowU.uPtr.value.copy(ptr.world); glowU.uGlow.value = 0.16 * ptr.glow;

    // The cut lines breathe: rebuild about 45 times a second.
    if (now >= rebuildAt && (state === 'main' || state === 'enter')) { rebuildCells(now); rebuildAt = now + 1 / 45; }

    // Hover pick.
    hotPiece = null;
    if (live && state === 'main') {
      const hit = ray.intersectObjects(pieces.map(p => p.mesh), false)[0];
      if (hit) hotPiece = pieces.find(p => p.mesh === hit.object);
    }

    // Flights.
    let flying = false;
    pieces.forEach((pc, i) => {
      if (state === 'out') { const d = i * 0.035; pc.f = easeInCubic(clamp((t - d) / T_FLY, 0, 1)); if (pc.f < 1) flying = true; }
      else if (state === 'back' || state === 'enter') {
        const d = (state === 'back' ? 0.25 : 0.05) + i * 0.03, u = clamp((t - d) / T_FLY, 0, 1);
        pc.f = 1 - easeOutBack(u); if (u < 1) flying = true;
      } else if (state === 'main') pc.f = 0;
    });
    if (state === 'out' && !flying) { state = 'defs'; if (pendingBack) goBack(); }
    if ((state === 'back' || state === 'enter') && !flying) { state = 'main'; layer.style.pointerEvents = ''; }

    // Fades: the five-features view comes in from 0.28 s over 0.4 s and leaves in 0.25 s.
    let dO = 0, bO = 0, lO = state === 'main' ? 1 : 0;
    if (state === 'out' || state === 'defs') { if (!defsOpened && t >= 0.28) openDefs(); dO = clamp((t - 0.28) / 0.4, 0, 1); bO = clamp((t - 0.3) / 0.3, 0, 1); if (state === 'defs') { dO = Math.max(dO, 1); bO = Math.max(bO, 1); } }
    if (state === 'back') { dO = 1 - clamp(t / 0.25, 0, 1); bO = dO; if (dO === 0) { defs.style.visibility = 'hidden'; back.style.visibility = 'hidden'; } }
    defs.style.opacity = dO; back.style.opacity = bO; layer.style.opacity = lO;

    // Pieces: hover spring, tip, flight.
    const sub = Math.ceil(dt / (1 / 120)), h = dt / sub;
    for (const pc of pieces) {
      const isHot = pc === hotPiece;
      let tz = 0, trx = 0, tryy = 0;
      if (isHot) {
        tz = (pc.nav ? 32 : 50) * g.S;
        const ox = clamp((ptr.local.x - pc.cx) / pc.hw, -1, 1), oy = clamp((ptr.local.y - pc.cy) / pc.hh, -1, 1);
        tryy = 0.24 * ox * (pc.nav ? 0.35 : 1); trx = -0.24 * oy;
      }
      for (let s = 0; s < sub; s++) { spring(pc, 'z', 'vz', tz, h); spring(pc, 'rx', 'vrx', trx, h); spring(pc, 'ry', 'vry', tryy, h); }
      pc.hov += ((isHot ? 1 : 0) - pc.hov) * (1 - Math.exp(-dt / 0.18));
      pc.mat.iridescence = 0.55 + 0.45 * pc.hov; pc.mat.envMapIntensity = 1 + 0.9 * pc.hov;
      eul.set(pc.rx, pc.ry, 0); qTip.setFromEuler(eul);
      if (pc.fly && pc.f !== 0) {
        flightOffset(pc, pc.f, tmpV); qFly.setFromAxisAngle(pc.fly.axis, pc.fly.ang * pc.f);
        pc.group.quaternion.copy(qFly).multiply(qTip);
        pc.group.position.set(pc.cx + tmpV.x, pc.cy + tmpV.y, pc.z + tmpV.z);
      } else { pc.group.quaternion.copy(qTip); pc.group.position.set(pc.cx, pc.cy, pc.z); }
      pc.group.visible = pc.f < 0.999;
    }

    // The back sliver: grows in after the shatter, wobbles, tips toward the pointer.
    let target = 0;
    if (state === 'out') target = t > 0.3 ? 1 : 0; else if (state === 'defs') target = 1;
    sl.s += (target - sl.s) * (1 - Math.exp(-dt / (target ? 0.12 : 0.07)));
    sliver.visible = sl.s > 0.01;
    if (sliver.visible) {
      let hx = 0, hy = 0;
      const shit = ptr.in && (sl.hover || ray.intersectObject(sliverMesh, false).length);
      if (shit) { const p = ray.ray.at((0 - ray.ray.origin.z) / ray.ray.direction.z, tmpV); hx = clamp((p.x - sl.cx) / sl.hw, -1, 1); hy = clamp((p.y - sl.cy) / sl.hh, -1, 1); }
      sl.ry += (0.14 * hx - sl.ry) * kp; sl.rx += (-0.14 * hy - sl.rx) * kp;
      sliver.rotation.set(0.08 + 0.03 * Math.sin(now * TAU * 0.9) + sl.rx, -0.16 + 0.04 * Math.sin(now * TAU * 1.05 + 1.3) + sl.ry, 0.01 * Math.sin(now * TAU * 0.7));
      sliver.scale.setScalar(Math.max(sl.s, 0.001));
    }

    renderer.render(scene, camera);

    // Keep the DOM text glued to the tilted slab.
    if (state === 'main' || state === 'enter') {
      const q = [[g.left, g.top], [g.left + g.bw, g.top], [g.left, g.bottom], [g.left + g.bw, g.bottom]].map(([x, y]) => {
        tmpV.set(x, y, g.faceZ).applyMatrix4(slab.matrixWorld).project(camera);
        return [(tmpV.x + 1) / 2 * W, (1 - tmpV.y) / 2 * H];
      });
      layer.style.transform = homography(g.bw, g.bh, q);
    }
  }

  function show() {
    if (visible) return;
    visible = true; root.hidden = false; needLayout = true;
    layout();
    newFlights(); pieces.forEach(p => { p.f = 1; p.z = p.vz = p.rx = p.vrx = p.ry = p.vry = 0; });
    defs.style.visibility = back.style.visibility = 'hidden'; defs.style.opacity = back.style.opacity = 0; sl.s = 0; pendingBack = false;
    layer.style.opacity = '0'; layer.style.pointerEvents = 'none';
    state = 'enter'; t0 = clock(); last = 0;
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function hide() {
    if (!visible) return;
    visible = false; root.hidden = true; state = 'hidden'; hot = null;
    if (raf) cancelAnimationFrame(raf); raf = 0;
  }
  return { show, hide, el: root };
}
