import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";

/* ---------- واجهة الصفحة: تقدم، كشف، عدّادات ---------- */
const bar = document.getElementById("progressBar");
addEventListener("scroll", () => {
  const h = document.documentElement;
  bar.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight) * 100) + "%";
}, { passive: true });

const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}), { threshold: .12 });
document.querySelectorAll(".reveal").forEach(el => io.observe(el));

const cio = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; cio.unobserve(e.target);
  const end = +e.target.dataset.count, t0 = performance.now();
  const tick = t => { const p = Math.min(1, (t - t0) / 1400);
    e.target.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))).toLocaleString("en");
    if (p < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}), { threshold: .5 });
document.querySelectorAll("[data-count]").forEach(el => cio.observe(el));

/* ---------- بيانات المناطق ---------- */
const ZONES = {
  overview: ["المشهد العام للجادة", "تصور متكامل يوضح الجادة بطولها، وساحة الجمهور بمدرجاتها المؤقتة، والبوابة الرئيسية للمهرجان. اختر منطقة لاستكشافها عن قرب.", [105, 70, 145], [0, 0, -24]],
  gate: ["البوابة الرئيسية لجادة المهرجان", "مدخل رئيسي يستقبل الزوار ويعلن هوية الجادة، بتصميم مستوحى من الطابع النجدي بشرفات مثلثة وزخارف تراثية، وهو منشأة مؤقتة قابلة للفك والتركيب وإعادة الاستخدام في المواسم اللاحقة، وترتبط مباشرة بساحة الجمهور.", [30, 16, -76], [0, 10, -124]],
  arena: ["ساحة الجمهور (المدرجات)", "مدرجات مؤقتة منحنية بمظلات قماشية تستوعب أعداداً كبيرة لمتابعة المسيرات والفعاليات، وفيها مدرج مستقل لمنصة البعد الإعلامي والوفود والسياح. تستضيف أيضاً المزادات والاحتفالات والبرامج التراثية.", [-56, 30, -28], [18, 5, -78]],
  investment: ["الجادة الاستثمارية (500 متر)", "مسار للمسيرات يتكامل مع مواقع تجارية وخدمات ضيافة ومطاعم ومقاهٍ: أكشاك ومحلات بأسقف قماشية وجلسات خارجية وأحواض نخل على جانبي النصف الثاني من الجادة، لخدمة زوار المهرجان طوال اليوم.", [40, 17, 6], [0, 3, -34]],
  festive: ["الجادة الاحتفالية (500 متر)", "مسار مخصص للمسيرات والاحتفاء بالمنقيات، دون أنشطة تجارية: أعلام المملكة وأعلام نادي الإبل على الجانبين، وممرات مشاة آمنة خلف سياج قصير، ومشهد احتفالي يليق بالموروث.", [38, 15, 92], [0, 3, 52]],
  track: ["مسار الإبل (المسار المركزي)", "مسار مخصص حصرياً لمسير المنقيات ومرافقيها أثناء العرض، محاط بفواصل آمنة، ويعمل دون تدخل الجمهور أو المشاة أو المركبات، متصلاً بطول 1,000 متر عبر القسمين دون انقطاع.", [17, 7, 34], [0, 3, 6]],
  walkway: ["ممرات المشاة", "ممران مرصوفان على جانبي المسار المركزي يمتدان بطول الجادة بالكامل، يفصل بينهما وبين مسار الإبل سياج قصير وأعمدة إنارة، بما يتيح للزوار التنقل ومشاهدة المسيرات بأمان وقرب.", [-30, 12, -6], [-13, 2, -30]]
};

/* ---------- المشهد ثلاثي الأبعاد ---------- */
const canvas = document.getElementById("scene");
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch (e) { console.error("GLFAIL", e && e.message);
  document.getElementById("stageFallback").hidden = false;
  canvas.remove();
  throw e;
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xf4e4c4, 190, 460);

const camera = new THREE.PerspectiveCamera(46, 1, .1, 900);
camera.position.set(...ZONES.overview[2]);

const controls = new OrbitControls(camera, canvas);
controls.target.set(...ZONES.overview[3]);
controls.enableDamping = true; controls.dampingFactor = .06;
controls.maxPolarAngle = Math.PI * .495;
controls.minDistance = 14; controls.maxDistance = 230;

/* سماء متدرجة */
{
  const c = document.createElement("canvas"); c.width = 4; c.height = 256;
  const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#7db9e8"); gr.addColorStop(.45, "#bfe0f2");
  gr.addColorStop(.75, "#f6e3c2"); gr.addColorStop(1, "#f9e8c8");
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(520, 24, 14),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false }));
  scene.add(sky);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(26, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff2c4, fog: false, transparent: true, opacity: .95 }));
  sun.position.set(-260, 190, -380); sun.lookAt(0, 0, 0); scene.add(sun);
}

/* إضاءة عصر ذهبي */
scene.add(new THREE.HemisphereLight(0xcfe6ff, 0xe0aa6a, .85));
const sunLight = new THREE.DirectionalLight(0xffe3b0, 2.4);
sunLight.position.set(-90, 95, -60);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -150; sunLight.shadow.camera.right = 150;
sunLight.shadow.camera.top = 170; sunLight.shadow.camera.bottom = -170;
sunLight.shadow.camera.far = 420; sunLight.shadow.bias = -0.0004;
scene.add(sunLight);
const fill = new THREE.DirectionalLight(0xbfd9ff, .35);
fill.position.set(80, 50, 90); scene.add(fill);

/* خامات */
const M = (color, rough = .9, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
const MAT = {
  sand: M(0xeed3a4), track: M(0xe6bb7e), walk: M(0xe9dcc4, .95), dirt: M(0xc98d54),
  clay: M(0xc47b3a), clayD: M(0xa8642c), cream: M(0xf3e5cb), white: M(0xfbf7ee),
  maroon: M(0x7a1e1e, .8), red: M(0xa52a22, .75), gold: M(0xc9962e, .55, { metalness: .35 }),
  wood: M(0x8a5a33), woodD: M(0x6b4225), green: M(0x1b6b3a, .8), palm: M(0x3d7a35, .95),
  palmD: M(0x2c5c28, .95), trunk: M(0x7d5a38), seat: M(0xb03028, .7),
  steel: M(0x9aa3a8, .45, { metalness: .6 }), dark: M(0x3a2a1c), glass: M(0x9fd4e8, .2, { metalness: .3 })
};
function noiseTex(base, dots, n = 2600, size = 256) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d"); g.fillStyle = base; g.fillRect(0, 0, size, size);
  for (let i = 0; i < n; i++) {
    g.fillStyle = dots[i % dots.length];
    g.globalAlpha = .12 + Math.random() * .25;
    g.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
MAT.sand.map = noiseTex("#f0d5a6", ["#d99e58", "#f4cd94", "#c98d4e"]);
MAT.sand.map.repeat.set(40, 40);
MAT.track.map = noiseTex("#e8bc80", ["#c98a44", "#efbc7c"]);
MAT.track.map.repeat.set(3, 60);
MAT.walk.map = noiseTex("#eadfc8", ["#d8c8a8", "#f7efdd"], 1400);
MAT.walk.map.repeat.set(2, 60);

function box(w, h, d, mat, x = 0, y = 0, z = 0, parent = scene) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, parent = scene, seg = 10) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
const zoneGroups = {};
function zone(name) { const g = new THREE.Group(); g.userData.zone = name; scene.add(g); zoneGroups[name] = g; return g; }

/* الأرض والكثبان */
{
  const ground = new THREE.Mesh(new THREE.CircleGeometry(430, 48), MAT.sand);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const duneMat = M(0xe9c48c); duneMat.map = MAT.sand.map;
  /* كثبان بعيدة فقط: حافتها لا تقترب من أي عنصر (الساحة/البوابة/المحلات) */
  [[-430, -360, 200, 26], [420, -390, 220, 30], [-470, 40, 210, 24], [480, 120, 230, 28],
   [-360, 430, 240, 28], [380, 450, 250, 32], [0, -560, 300, 34], [-120, 560, 300, 30]].forEach(([x, z, r, h]) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12), duneMat);
    d.scale.y = h / r; d.position.set(x, -1.5, z); d.receiveShadow = true; scene.add(d);
  });
  for (let i = 0; i < 70; i++) { /* صخور وشجيرات بعيدة عن المحور والمنشآت تماماً */
    const a = Math.random() * Math.PI * 2, r = 120 + Math.random() * 200;
    const x = Math.cos(a) * r, z = Math.sin(a) * r * .85;
    if (Math.abs(x) < 85 && z > -190 && z < 170) continue;
    if (Math.random() < .45) {
      const s2 = new THREE.Mesh(new THREE.DodecahedronGeometry(.4 + Math.random() * .8), M(0xa98a68));
      s2.position.set(x, .3, z); s2.castShadow = true; scene.add(s2);
    } else {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.6 + Math.random() * .7, 0), M(0x7a7a3e));
      b.scale.y = .55; b.position.set(x, .4, z); b.castShadow = true; scene.add(b);
    }
  }
}

/* أبعاد الجادة: المحور z من -96 (البوابة) إلى +104 */
const gTrack = zone("track"), gWalk = zone("walkway"),
      gFest = zone("festive"), gInv = zone("investment"),
      gGate = zone("gate"), gArena = zone("arena");

/* المسار المركزي والممرات والمسارات الترابية */
{
  const track = box(15, .3, 236, MAT.track, 0, .15, -10, gTrack); track.castShadow = false;
  box(15.6, .34, 236, MAT.clayD, 0, .1, -10, gTrack).castShadow = false;
  [-11.6, 11.6].forEach(x => {
    const w = box(6.4, .36, 236, MAT.walk, x, .18, -10, gWalk); w.castShadow = false;
    const d = box(8, .22, 236, MAT.dirt, x * 2.05, .11, -10, scene); d.castShadow = false;
  });
  /* سياج قصير: أعمدة وحبلان */
  const postGeo = new THREE.CylinderGeometry(.09, .11, 1.05, 6);
  const posts = new THREE.InstancedMesh(postGeo, MAT.woodD, 240);
  const m4 = new THREE.Matrix4(); let pi = 0;
  [-7.9, 7.9].forEach(x => { for (let z = -122; z <= 104; z += 4) {
    if (pi >= 240) break; m4.setPosition(x, .55, z); posts.setMatrixAt(pi++, m4); } });
  posts.count = pi; posts.castShadow = true; gWalk.add(posts);
  [-7.9, 7.9].forEach(x => [.95, .55].forEach(y => {
    const rope = cyl(.035, .035, 230, MAT.maroon, x, y, -10, gWalk, 5);
    rope.rotation.x = Math.PI / 2; rope.castShadow = false;
  }));
  /* أعمدة إنارة قصيرة مضيئة */
  const lampMat = M(0xffd98a, .4, { emissive: 0xffb84d, emissiveIntensity: 1.6 });
  [-8.6, 8.6].forEach(x => { for (let z = -120; z <= 100; z += 12) {
    box(.34, 1.25, .34, MAT.woodD, x, .62, z, gWalk);
    box(.44, .4, .44, lampMat, x, 1.42, z, gWalk);
  }});
}

/* ---------- أعلام متموجة ---------- */
const flags = [];
function flagTexture(kind) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 170;
  const g = c.getContext("2d");
  if (kind === "club") {
    g.fillStyle = "#fdfaf2"; g.fillRect(0, 0, 256, 170);
    g.strokeStyle = "#c9962e"; g.lineWidth = 5; g.strokeRect(8, 8, 240, 154);
    g.fillStyle = "#7a1e1e"; g.font = "bold 40px sans-serif"; g.textAlign = "center";
    g.fillText("نادي الإبل", 128, 82);
    g.fillStyle = "#c9962e"; g.font = "bold 24px sans-serif";
    g.fillText("CAMEL CLUB", 128, 122);
    g.strokeStyle = "#7a1e1e"; g.lineWidth = 4;
    g.beginPath(); g.moveTo(58, 146); g.quadraticCurveTo(128, 132, 198, 146); g.stroke();
  } else { /* راية عنابية برسم جمل */
    g.fillStyle = "#7a1e1e"; g.fillRect(0, 0, 170, 256);
    g.strokeStyle = "#e3b959"; g.lineWidth = 5; g.strokeRect(8, 8, 154, 240);
    g.fillStyle = "#f3e5cb";
    g.beginPath();
    g.moveTo(38, 150); g.lineTo(48, 118); g.lineTo(66, 112); g.lineTo(74, 92);
    g.lineTo(84, 96); g.lineTo(82, 112); g.lineTo(104, 116); g.lineTo(118, 104);
    g.lineTo(132, 114); g.lineTo(124, 128); g.lineTo(132, 156); g.lineTo(122, 158);
    g.lineTo(116, 140); g.lineTo(84, 142); g.lineTo(78, 160); g.lineTo(68, 158);
    g.lineTo(70, 140); g.lineTo(48, 138); g.lineTo(42, 158); g.lineTo(33, 156);
    g.closePath(); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const TEX = { club: flagTexture("club"), banner: flagTexture("banner") };
/* علم المملكة الرسمي: ملف Flag of Saudi Arabia.svg من Wikimedia Commons (ملك عام)،
   بنسبة رسمية 3:2، شهادة بخط الثلث وسيف أسفلها */
TEX.sa = new THREE.TextureLoader().load("assets/saudi-flag.png");
TEX.sa.colorSpace = THREE.SRGBColorSpace; TEX.sa.anisotropy = 8;
function makeFlag(kind, w, h) {
  /* وجهان منفصلان متعاكسان: الشعار يُقرأ صحيحاً من الأمام والخلف، لا معكوساً */
  const grp = new THREE.Group();
  [0, Math.PI].forEach((ry, i) => {
    const geo = new THREE.PlaneGeometry(w, h, 16, 9);
    let tex = TEX[kind];
    if (i && kind !== "club") { /* وجه خلفي مطابق للأمامي: اتجاه السيف نحو الطرف الحر */
      if (!TEX[kind + "Back"]) {
        const bt = TEX[kind].clone(); bt.wrapS = THREE.RepeatWrapping; bt.repeat.x = -1;
        bt.needsUpdate = true; TEX[kind + "Back"] = bt;
      }
      tex = TEX[kind + "Back"];
    }
    const mat = new THREE.MeshStandardMaterial({ map: tex, side: THREE.FrontSide, roughness: .85 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.y = ry;
    mesh.position.z = i ? -0.035 : 0.035;
    mesh.castShadow = true;
    mesh.userData.base = geo.attributes.position.array.slice();
    mesh.userData.w = w; mesh.userData.phase = grp.userData.phase ?? (grp.userData.phase = Math.random() * 6.28);
    flags.push(mesh); grp.add(mesh);
  });
  return grp;
}
function flagPole(x, z, kind, parent, tall = 13, fscale = 1) {
  cyl(.09, .13, tall, MAT.steel, x, tall / 2, z, parent, 8);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.24, 10, 8), MAT.gold);
  ball.position.set(x, tall + .2, z); parent.add(ball);
  const f = makeFlag(kind, 4.8 * fscale, 3.2 * fscale); /* نسبة رسمية 3:2 */
  f.position.set(x + (x < 0 ? 2.45 : -2.45) * fscale, tall - 1.8 * fscale, z);
  if (x > 0) f.rotation.y = Math.PI;
  parent.add(f);
}
/* أعلام النصف الاحتفالي المتناوبة */
for (let i = 0; i < 9; i++) {
  const z = 14 + i * 11;
  flagPole(-15.5, z, i % 2 ? "club" : "sa", gFest);
  flagPole(15.5, z + 5.5, i % 2 ? "sa" : "club", gFest);
}
/* رايات عنابية على النصف الاستثماري */
[-15.5, 15.5].forEach(x => { for (let z = -78; z <= -6; z += 14.4) {
  cyl(.09, .13, 9.5, MAT.woodD, x, 4.75, z, gInv, 8);
  box(2.6, .16, .16, MAT.woodD, x, 9.3, z, gInv);
  const b = makeFlag("banner", 2.3, 3.6);
  b.position.set(x, 7.4, z); b.rotation.y = Math.PI / 2; gInv.add(b);
}});

/* نماذج واقعية جاهزة CC0 من Mint (موثقة في SCENE-AUDIT.md) */
const modelQueue=[];
function loadModel(file,cb){modelQueue.push([file,cb]);}
function cloneModel(proto,height){
  const bb=new THREE.Box3().setFromObject(proto),sz=bb.getSize(new THREE.Vector3());
  const o=proto.clone(true),sc=height/sz.y;o.scale.setScalar(sc);
  o.position.y=-bb.min.y*sc;
  o.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=true;}});
  const g=new THREE.Group();g.add(o);return g;
}
{
  const draco=new DRACOLoader();draco.setDecoderPath("models/draco/");
  const loader=new GLTFLoader();loader.setDRACOLoader(draco);
  const cache={};
  window.__loadQueuedModels=()=>{
    modelQueue.forEach(([file,cb])=>{
      if(cache[file]){cache[file].then(cb);return;}
      cache[file]=new Promise(res=>loader.load("models/"+file,g=>res(g.scene),undefined,e=>console.error("MODEL",file,e)));
      cache[file].then(cb);
    });
  };
}

/* ---------- نخيل: نموذج نخلة تمر واقعي CC0 ---------- */
let frondTex = null;
function makeFrondTex() {
  if (frondTex) return frondTex;
  const c = document.createElement("canvas"); c.width = 256; c.height = 512;
  const g = c.getContext("2d");
  g.clearRect(0, 0, 256, 512);
  g.strokeStyle = "#5a6b2a"; g.lineWidth = 7;
  g.beginPath(); g.moveTo(128, 512); g.quadraticCurveTo(128, 256, 128, 6); g.stroke();
  for (let i = 0; i < 64; i++) {
    const t = i / 64, y = 500 - t * 478, len = 112 * Math.sin(Math.PI * Math.min(1, t * 1.12)) + 6;
    const droop = 34 + t * 26;
    [-1, 1].forEach(sd => {
      g.strokeStyle = i % 3 ? "#2e6330" : "#477a38";
      g.lineWidth = 4.2 - t * 1.8;
      g.beginPath(); g.moveTo(128, y);
      g.quadraticCurveTo(128 + sd * len * .6, y - 16, 128 + sd * len, y + droop);
      g.stroke();
    });
  }
  frondTex = new THREE.CanvasTexture(c);
  frondTex.colorSpace = THREE.SRGBColorSpace;
  frondTex.anisotropy = 4;
  return frondTex;
}
function palm(x, z, parent, s = 1) {
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=Math.random()*6.28;parent.add(g);
  cyl(1.15,.95,.8,M(0xb98a4e),0,.4,0,g,12);
  loadModel("date-palm-tree.glb",proto=>{const t=cloneModel(proto,10.5*s);t.position.y=.55;g.add(t);});
  return g;
}
[-19, 19].forEach(x => { for (let z = -72; z <= 0; z += 18) palm(x, z + (x < 0 ? 4 : -2), gInv, .95 + Math.random() * .25); });
palm(-25, -116, gGate, 1.15); palm(25, -116, gGate, 1.1);
palm(-27, 100, gFest, .95); palm(27, 104, gFest, .9);

/* ---------- محلات النصف الاستثماري ---------- */
function shop(x, z, side, i) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  gInv.add(g);
  const wallMat = [M(0xc99a5e), M(0xbd8a4e), M(0xd2a468)][i % 3]; /* أكشاك خشبية كما في الصورة */
  box(9, 4.6, 6, wallMat, 0, 2.3, 0, g);                       /* جسم المحل */
  box(9.4, .5, 6.4, MAT.wood, 0, 4.85, 0, g);                  /* إفريز */
  const roofMat = M(0xf3e3c0, .95, { side: THREE.DoubleSide });
  [-1, 1].forEach(rs => { const rp = box(10.2, .16, 4.1, roofMat, 0, 6.05, rs * 1.65, g); rp.rotation.x = rs * .46; });
  box(10.7, .3, .5, MAT.maroon, 0, 7.05, 0, g);
  const awn = box(9.2, .14, 3.4, i % 2 ? MAT.maroon : M(0xe9d3a3), 0, 3.95, 4.6, g); awn.rotation.x = .38;
  [-4.4, 4.4].forEach(px => cyl(.13, .13, 5.6, MAT.woodD, px, 2.8, 3.6, g, 7));
  box(7.6, 3.1, .18, M(0x4a3421), 0, 1.85, 3.05, g);           /* واجهة زجاجية داكنة */
  const glow = box(7.2, 2.7, .1, M(0xffd9a0, .5, { emissive: 0xffa64d, emissiveIntensity: .85 }), 0, 1.85, 3.12, g);
  glow.castShadow = false;
  [-2.6, 0, 2.6].forEach(px => box(.22, 3.1, .24, MAT.woodD, px, 1.85, 3.18, g));
  { /* لوحة محل باسم مكتوب */
    const names = ["مقهى الجادة", "مطعم المهرجان", "ضيافة تراثية", "مشروبات ساخنة", "مأكولات شعبية", "حلويات وتمور"];
    const c = document.createElement("canvas"); c.width = 512; c.height = 96;
    const g2 = c.getContext("2d");
    g2.fillStyle = i % 2 ? "#7a1e1e" : "#5c3418"; g2.fillRect(0, 0, 512, 96);
    g2.strokeStyle = "#e3b959"; g2.lineWidth = 4; g2.strokeRect(6, 6, 500, 84);
    g2.fillStyle = "#fdf3e3"; g2.textAlign = "center"; g2.font = "900 52px Tajawal, sans-serif";
    g2.fillText(names[i % names.length], 256, 66);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.05, .22),
      [MAT.woodD, MAT.woodD, MAT.woodD, MAT.woodD,
       new THREE.MeshStandardMaterial({ map: tex, roughness: .8 }), MAT.woodD]);
    sign.position.set(0, 4.1, 3.25); sign.castShadow = true; g.add(sign);
  }
  [-3.4, 3.4].forEach(px => { /* فوانيس واجهة دافئة */
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.22, 9, 7),
      M(0xffe2a8, .3, { emissive: 0xffa64d, emissiveIntensity: 2 }));
    lamp.position.set(px, 3.3, 3.45); g.add(lamp);
  });
  /* جلسة خارجية: طاولات وكراسٍ ومظلة */
  [-2.8, 2.8].forEach(px => {
    cyl(.09, .09, 2.6, MAT.woodD, px, 1.3, 6.4, g, 6);
    const umb = new THREE.Mesh(new THREE.ConeGeometry(2.6, .95, 12), MAT.cream);
    umb.position.set(px, 2.9, 6.4); umb.castShadow = true; g.add(umb);
    cyl(.95, .95, .12, MAT.white, px, 1.05, 6.4, g, 14);
    cyl(.08, .08, 1, MAT.steel, px, .5, 6.4, g, 6);
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * 6.28 + i;
      box(.55, .1, .55, MAT.wood, px + Math.cos(a) * 1.45, .62, 6.4 + Math.sin(a) * 1.45, g);
      box(.55, .75, .1, MAT.wood, px + Math.cos(a) * 1.72, 1, 6.4 + Math.sin(a) * 1.72, g)
        .rotation.y = -a + Math.PI / 2;
    }
  });
  /* أحواض نباتات */
  [-4.6, 4.6].forEach(px => {
    cyl(.62, .5, .95, M(0xb98a4e), px, .48, 5.2, g, 9);
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(.72, 1), MAT.palm);
    bush.position.set(px, 1.45, 5.2); bush.castShadow = true; g.add(bush);
  });
  return g;
}
for (let i = 0; i < 6; i++) {
  shop(-21.5, -70 + i * 13.5, -1, i);
  shop(21.5, -63 + i * 13.5, 1, i + 2);
}

/* ---------- البوابة الرئيسية ---------- */
function camelSilhouette(scale, mat) {
  const s = new THREE.Shape();
  const pts = [[0,0],[.4,1.5],[1.1,1.8],[1.5,3.1],[1.9,3.3],[1.9,2.6],[3.2,2.5],[4.1,1.9],[4.9,2.3],[5.2,1.9],[4.7,1.5],[5.1,0],[4.6,0],[4.2,1.1],[2.2,1.2],[1.9,0],[1.4,0],[1.5,1.1],[.7,1.1],[.5,0]];
  s.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => s.lineTo(p[0], p[1]));
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .18, bevelEnabled: false }), mat);
  m.scale.setScalar(scale); m.castShadow = true; return m;
}
{
  const gz = -124;
  box(46, .8, 14, M(0xdcc49c), 0, .4, gz + 2, gGate).castShadow = false; /* قاعدة مرصوفة */
  [-13.5, 13.5].forEach(x => {
    box(11, 21, 5.5, MAT.clay, x, 10.5, gz, gGate);                    /* جناح */
    box(11.3, 21.3, .5, M(0x6b3d1c), x, 10.5, gz + 2.65, gGate);       /* لوح واجهة بني غامق كما في الصورة */
    box(11.3, .6, .6, MAT.gold, x, 20.9, gz + 2.7, gGate);
    box(11.3, .6, .6, MAT.gold, x, .9, gz + 2.7, gGate);
    [-5.2, 5.2].forEach(dx => {                                       /* أعمدة مضيئة ذهبية */
      box(.85, 20.4, .85, M(0xffc46b, .4, { emissive: 0xff9a2e, emissiveIntensity: 1.15 }), x + dx, 10.4, gz + 2.9, gGate);
    });
    for (let ly = 2.4; ly < 20; ly += 2.9)                            /* نقاط إضاءة على الواجهة */
      [-4.2, 4.2].forEach(dx => {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(.17, 8, 6),
          M(0xffe2a8, .3, { emissive: 0xffb84d, emissiveIntensity: 2.2 }));
        dot.position.set(x + dx, ly, gz + 3.05); gGate.add(dot);
      });
    box(11.8, 1, 6.2, MAT.clayD, x, 21.4, gz, gGate);
    for (let i = 0; i < 5; i++) {                                    /* شرفات مثلثة نجدية */
      const tri = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.2, 4), MAT.clay);
      tri.rotation.y = Math.PI / 4; tri.scale.z = .45;
      tri.position.set(x - 4.4 + i * 2.2, 23, gz); tri.castShadow = true; gGate.add(tri);
    }
    /* زخارف مثلثات بيضاء */
    for (let r = 0; r < 3; r++) for (let i = 0; i <= r + 1; i++) {
      const t = new THREE.Mesh(new THREE.ConeGeometry(.62, 1.05, 3), MAT.white);
      t.scale.z = .18; t.rotation.x = 0;
      t.position.set(x - (r + 1) * .85 + i * 1.7, 12.6 - r * 1.7, gz + 2.56);
      gGate.add(t);
    }
    [-3, 3].forEach(dx => box(1.1, 2.2, .2, MAT.white, x + dx, 14.8, gz + 2.56, gGate));
    const sil = camelSilhouette(1.35, M(0xe8c877, .5, { metalness: .3, emissive: 0x8a5a10, emissiveIntensity: .35 }));
    sil.position.set(x - 3.5, 5.2, gz + 2.95); gGate.add(sil);
    flagPole(x, gz - 1, "sa", gGate, 29, 1.45);
  });
  box(17, 4.6, 4.4, M(0x6b3d1c), 0, 15.2, gz, gGate);                  /* عتبة علوية غامقة كما في الصورة */
  box(17.8, .8, 5, MAT.gold, 0, 17.8, gz, gGate);
  /* لوحة البوابة بنص مرسوم */
  const c = document.createElement("canvas"); c.width = 1024; c.height = 256;
  const g2 = c.getContext("2d");
  g2.fillStyle = "#5c3418"; g2.fillRect(0, 0, 1024, 256);
  g2.strokeStyle = "#e3b959"; g2.lineWidth = 8; g2.strokeRect(16, 16, 992, 224);
  g2.fillStyle = "#fdf3e3"; g2.textAlign = "center";
  g2.font = "900 92px Tajawal, sans-serif";
  g2.fillText("البوابة الرئيسية للمهرجان", 512, 118);
  g2.fillStyle = "#e3b959"; g2.font = "700 52px Tajawal, sans-serif";
  g2.fillText("جادة المهرجان", 512, 200);
  const signTex = new THREE.CanvasTexture(c); signTex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.BoxGeometry(11.6, 3.6, .3),
    [MAT.clayD, MAT.clayD, MAT.clayD, MAT.clayD,
     new THREE.MeshStandardMaterial({ map: signTex, roughness: .8 }), MAT.clayD]);
  sign.position.set(0, 15.2, gz + 2.35); sign.castShadow = true; gGate.add(sign);
  [-7.6, 7.6].forEach(x => {                                          /* أعمدة الفتحة المضيئة */
    box(1.6, 13, 4.6, MAT.clay, x, 6.5, gz, gGate);
    box(.7, 12.6, .7, M(0xffc46b, .4, { emissive: 0xff9a2e, emissiveIntensity: 1.2 }), x + (x < 0 ? .95 : -.95), 6.5, gz + 2.2, gGate);
    box(2, .7, 5, MAT.gold, x, 13.2, gz, gGate);
  });
  [-19, 19].forEach(x => {                                            /* أحواض نخيل عند البوابة */
    cyl(1.5, 1.2, 1.1, M(0xb98a4e), x, .55, gz + 6, gGate, 10);
  });
}

/* ---------- ساحة الجمهور: مدرجات واضحة مقروءة من الجوال ----------
   إعادة بناء كاملة: ٧ صفوف كبيرة فقط، مقاعد حمراء مفردة كبيرة،
   هيكل سقالات ودعامات ظاهرة، مظلة خفيفة فوق الصف الأخير فقط،
   جمهور من نماذج واقعية CC0، ومنصة إعلامية مثبتة بسقالات وسلم. */
{
  const centerZ=-78;
  const concrete=M(0xe8dcc6,.95), concreteD=M(0xcdbb98,.95);
  const seatMat=M(0xb42318,.55), seatBackMat=M(0x8f1a12,.55);
  const ROWS=7, ROW_D=2.35, ROW_H=1.3;
  const seatGeo=new THREE.BoxGeometry(1.12,.22,1.0);
  const backGeo=new THREE.BoxGeometry(1.12,1.05,.18);
  const crowdSpots=[]; /* مواضع الجمهور الواقعي */
  [-1,1].forEach(side=>{
    /* ثلاث كتل: وسطى وجناحان مائلان كما في صورة المقترح */
    [{dz:0,ang:0,w:30},{dz:-24,ang:-.42,w:22},{dz:24,ang:.42,w:22}].forEach(sec=>{
      const g=new THREE.Group();
      g.position.set(side*20,0,centerZ+sec.dz);
      g.rotation.y=side<0?Math.PI-sec.ang:sec.ang; /* الواجهة نحو الساحة */
      gArena.add(g);
      const W=sec.w;
      /* قاعدة وهيكل سقالات: أعمدة أمامية وخلفية وعوارض قطرية */
      box(W,.7,ROWS*ROW_D+2.4,concreteD,0,.35,ROWS*ROW_D/2,g);
      for(let i=0;i<=6;i++){
        const x=-W/2+i*W/6;
        cyl(.17,.17,ROWS*ROW_H+1.2,MAT.steel,x,(ROWS*ROW_H+1.2)/2,ROWS*ROW_D+.6,g,8);
        cyl(.15,.15,2.6,MAT.steel,x,1.3,-.7,g,8);
        const diag=box(.14,ROWS*ROW_H+1.6,.14,MAT.steel,x,(ROWS*ROW_H)/2,ROWS*ROW_D/2,g);
        diag.rotation.x=.72;
      }
      box(W,.35,.35,MAT.steel,0,ROWS*ROW_H+.9,ROWS*ROW_D+.6,g);
      /* جدار خلفي واضح */
      box(W,ROWS*ROW_H+2.2,.7,M(0xe2cda6,.95),0,(ROWS*ROW_H+2.2)/2,ROWS*ROW_D+1.25,g);
      box(W,.55,.9,MAT.maroon,0,ROWS*ROW_H+2.35,ROWS*ROW_D+1.25,g);
      /* صفوف كبيرة: مصطبة فاتحة + حافة عنابية + مقاعد حمراء مفردة كبيرة */
      const perRow=Math.floor(W/1.45);
      const seats=new THREE.InstancedMesh(seatGeo,seatMat,ROWS*perRow);
      const backs=new THREE.InstancedMesh(backGeo,seatBackMat,ROWS*perRow);
      const m4=new THREE.Matrix4(); let si=0;
      for(let r=0;r<ROWS;r++){
        const y=.7+r*ROW_H, z=r*ROW_D;
        const step=box(W,ROW_H,ROW_D+.25,r%2?concrete:M(0xf0e4ca,.95),0,y-ROW_H/2+.7,z,g);
        step.castShadow=false;
        box(W,.2,.24,MAT.maroon,0,y+.62,z-ROW_D/2+.1,g);
        for(let k=0;k<perRow;k++){
          if(k%9===4) continue; /* ممرات سلالم */
          const x=-W/2+1+k*1.45;
          m4.identity(); m4.setPosition(x,y+.85,z+.15); seats.setMatrixAt(si,m4);
          m4.identity(); m4.setPosition(x,y+1.35,z+.68); backs.setMatrixAt(si,m4); si++;
          if(Math.random()<.34) crowdSpots.push({g,x,y:y+.95,z:z+.25});
        }
        /* درجات الممرات */
        [-W/2+1+4*1.45,-W/2+1+13*1.45].forEach(x=>{
          if(Math.abs(x)<W/2-1) box(1.35,.22,ROW_D,M(0xf7efdd,.95),x,y+.72,z,g);
        });
      }
      seats.count=si; backs.count=si; seats.castShadow=true; g.add(seats); g.add(backs);
      /* درابزين أمامي واضح */
      box(W,.12,.12,MAT.steel,0,2.5,-1.15,g); box(W,.1,.1,MAT.steel,0,1.85,-1.15,g);
      for(let i=0;i<=10;i++) cyl(.06,.06,1.9,MAT.steel,-W/2+i*W/10,1.6,-1.15,g,6);
      /* مظلة قماشية خفيفة فوق الصف الأخير فقط، لا تحجب المقاعد */
      const canopy=new THREE.Mesh(new THREE.BoxGeometry(W, .16, 4.6),
        M(0xfaf3e2,.95,{side:THREE.DoubleSide}));
      canopy.position.set(0,ROWS*ROW_H+4.1,ROWS*ROW_D-.6);
      canopy.rotation.x=.16; canopy.castShadow=true; g.add(canopy);
      box(W,.5,.16,MAT.maroon,0,ROWS*ROW_H+3.75,ROWS*ROW_D-2.85,g);
      for(let i=0;i<=6;i++) cyl(.11,.11,3.4,MAT.steel,-W/2+i*W/6,ROWS*ROW_H+2.6,ROWS*ROW_D+.5,g,7);
    });
  });
  /* جمهور واقعي: رجال بثوب وشيخ بمشلح وامرأة بعباية (CC0)،
     أجسامهم خلف مساند المقاعد فتظهر جذوعهم ورؤوسهم كجالسين */
  const crowdFiles=["arab-man-in-thobe.glb","arab-man-in-thobe.glb","arab-sheikh-in-bisht.glb","arab-woman-in-abaya.glb"];
  crowdSpots.filter((_,i)=>i%2===0).slice(0,80).forEach((sp,i)=>{
    loadModel(crowdFiles[i%4],proto=>{
      const p=cloneModel(proto,3.1);
      p.position.set(sp.x,sp.y-.15,sp.z+.3);
      p.rotation.y=Math.PI+(Math.random()-.5)*.35;
      sp.g.add(p);
    });
  });
  /* منصة البعد الإعلامي: مدمجة في المدرج الشرقي ومثبتة بسقالات وسلم */
  {
    const g=new THREE.Group(); g.position.set(16.5,0,centerZ); g.rotation.y=-Math.PI/2; gArena.add(g);
    const deckY=7.8;
    /* سقالات تصل المنصة بالأرض: ٨ أعمدة وعوارض قطرية وقواعد */
    [-6.5,-2.2,2.2,6.5].forEach(px=>[-2.6,2.6].forEach(pz=>{
      cyl(.19,.19,deckY,MAT.steel,px,deckY/2,pz,g,9);
      cyl(.55,.65,.35,concreteD,px,.18,pz,g,10);
    }));
    [-6.5,0,6.5].forEach(px=>{
      const d1=box(.15,deckY+.8,.15,MAT.steel,px,deckY/2,0,g); d1.rotation.x=.62;
      const d2=box(.15,deckY+.8,.15,MAT.steel,px,deckY/2,0,g); d2.rotation.x=-.62;
    });
    box(14.6,.4,.4,MAT.steel,0,deckY-.5,2.6,g); box(14.6,.4,.4,MAT.steel,0,deckY-.5,-2.6,g);
    box(14.6,.3,.3,MAT.steel,0,3.1,2.6,g); box(14.6,.3,.3,MAT.steel,0,3.1,-2.6,g);
    /* أرضية المنصة وإطارها */
    box(15,.55,6.6,MAT.woodD,0,deckY,0,g);
    box(15.3,.3,6.9,MAT.gold,0,deckY-.4,0,g);
    /* سلم وصول جانبي بدرجات ودرابزين */
    for(let i=0;i<9;i++) box(2.2,.22,.85,MAT.steel,8.6,deckY-.7-i*.72,2.4-i*.62,g);
    const srail=box(.1,.1,7.6,MAT.steel,9.65,deckY-2.4,-.1,g); srail.rotation.x=.86;
    const srail2=box(.1,.1,7.6,MAT.steel,7.55,deckY-2.4,-.1,g); srail2.rotation.x=.86;
    /* جدار خلفي ومظلة خفيفة بأعمدة */
    box(15,3.4,.5,MAT.maroon,0,deckY+1.95,-3.05,g);
    const canopy=new THREE.Mesh(new THREE.BoxGeometry(15.6,.16,7.4),
      M(0xfaf3e2,.95,{side:THREE.DoubleSide}));
    canopy.position.set(0,deckY+5.6,-.2); canopy.rotation.x=.1; canopy.castShadow=true; g.add(canopy);
    [-7,7].forEach(px=>[-3,2.8].forEach(pz=>cyl(.11,.11,5.4,MAT.steel,px,deckY+2.7,pz,g,7)));
    /* درابزين أمامي وطاولة وشاشات */
    box(14.8,.11,.11,MAT.steel,0,deckY+1.85,3.2,g);
    for(let px=-7;px<=7;px+=1.75) cyl(.055,.055,1.55,MAT.steel,px,deckY+1.05,3.2,g,6);
    box(12.5,.2,1.15,MAT.wood,0,deckY+1.15,2.35,g);
    [-4.5,-1.5,1.5,4.5].forEach(px=>{
      box(1.6,1.0,.1,M(0x22303e,.3,{emissive:0x2a5a7a,emissiveIntensity:.9}),px,deckY+1.85,2.6,g);
    });
    /* لوحة مقروءة تواجه الساحة */
    const c=document.createElement("canvas");c.width=1400;c.height=260;
    const g2=c.getContext("2d");g2.fillStyle="#7a1e1e";g2.fillRect(0,0,1400,260);
    g2.strokeStyle="#e3b959";g2.lineWidth=10;g2.strokeRect(14,14,1372,232);
    g2.fillStyle="#fdf3e3";g2.textAlign="center";g2.font="900 128px Tajawal, sans-serif";
    g2.fillText("منصة البعد الإعلامي",700,172);
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(13.6,2.53),
      new THREE.MeshStandardMaterial({map:tex,roughness:.75}));
    sign.position.set(0,deckY-1.75,3.36);g.add(sign);
    box(14,2.8,.25,MAT.maroon,0,deckY-1.75,3.2,g);
    /* كاميرات بث واقعية على حوامل واقعية + مصورون واقعيون خلفها */
    [-4.8,-1.6,1.6,4.8].forEach((cx,i)=>{
      loadModel("camera-tripod.glb",proto=>{
        const t=cloneModel(proto,2.5);t.position.set(cx,deckY+.28,1.15);t.rotation.y=Math.PI;g.add(t);
      });
      loadModel("professional-video-camera.glb",proto=>{
        const cam=cloneModel(proto,1.55);cam.position.set(cx,deckY+2.55,1.15);
        cam.rotation.y=Math.PI;g.add(cam);
      });
      loadModel(i===1?"arab-sheikh-in-bisht.glb":"arab-man-in-thobe.glb",proto=>{
        const p=cloneModel(proto,2.7);p.position.set(cx,deckY+.28,-.55);p.rotation.y=0;g.add(p);
      });
    });
    [-6.2,6.2].forEach((cx,i)=>{ /* إعلاميان عند الطاولة */
      loadModel(i?"arab-woman-in-abaya.glb":"arab-man-in-thobe.glb",proto=>{
        const p=cloneModel(proto,2.65);p.position.set(cx,deckY+.28,1.7);p.rotation.y=0;g.add(p);
      });
    });
  }
  const arenaFloor=box(32,.34,64,MAT.track,0,.17,centerZ,gArena);
  arenaFloor.castShadow=false;
  [-16,16].forEach(x=>{for(let z=centerZ-30;z<=centerZ+30;z+=4)
    cyl(.08,.1,1.1,MAT.woodD,x,.55,z,gArena,6);});
}

/* ---------- أشخاص بثياب وشمغ وعقل ---------- */
const walkers = [];
let shemTexCache = {};
function shemaghTex(color) {
  if (shemTexCache[color]) return shemTexCache[color];
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d");
  const base = "#" + color.toString(16).padStart(6, "0");
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = color === 0xfbf7ee ? "rgba(160,140,110,.55)" : "rgba(255,255,255,.75)";
  g.lineWidth = 2;
  for (let i = 0; i <= 128; i += 16) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke();
  }
  g.strokeStyle = color === 0xfbf7ee ? "rgba(160,140,110,.3)" : "rgba(120,10,10,.5)";
  for (let i = 8; i <= 128; i += 16) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  shemTexCache[color] = t; return t;
}
function person(x, z, parent, opts = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  g.rotation.y = opts.rot ?? Math.random() * 6.28;
  const thobeCol = opts.color ?? [0xfbf7ee, 0xfbf7ee, 0xf3e5cb, 0xe8e2d4, 0xdfe4ea, 0x4a4238][Math.floor(Math.random() * 6)];
  const thobe = M(thobeCol, .95), skin = M([0xc98d5e, 0xb87a4e, 0xd9a06b][Math.floor(Math.random() * 3)], .8);
  const legs = [];
  [-1, 1].forEach(sd => {
    const hip = new THREE.Group(); hip.position.set(sd * .17, .98, 0); g.add(hip);
    cyl(.115, .085, .92, skin, 0, -.46, 0, hip, 9);
    box(.19, .06, .42, M(0x6b4225), 0, -.95, .09, hip);          /* نعل */
    box(.05, .05, .3, M(0x4a3421), 0, -.9, .1, hip);             /* سير النعل */
    legs.push(hip);
  });
  const robePts = [];
  [[.001,0],[.5,0],[.52,.12],[.46,.55],[.4,1.0],[.36,1.35],[.37,1.58],[.3,1.72],[.16,1.8]]
    .forEach(pt => robePts.push(new THREE.Vector2(pt[0], pt[1])));
  const robeGeo = new THREE.LatheGeometry(robePts, 28);
  { /* طيات قماش عمودية في أسفل الثوب */
    const pos = robeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const a = Math.atan2(z, x), fold = Math.sin(a * 9) * .028 * Math.max(0, 1 - y / 1.5);
      const r = Math.hypot(x, z) + fold;
      if (r > .01) { pos.setX(i, Math.cos(a) * r); pos.setZ(i, Math.sin(a) * r); }
    }
    robeGeo.computeVertexNormals();
  }
  const robe = new THREE.Mesh(robeGeo, thobe);
  robe.position.y = .16; robe.castShadow = true; g.add(robe);
  const hem = new THREE.Mesh(new THREE.TorusGeometry(.5, .028, 6, 28), thobe);
  hem.rotation.x = Math.PI / 2; hem.position.y = .18; g.add(hem);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(.36, 12, 9), thobe);
  chest.scale.set(1.12, .82, .78); chest.position.y = 1.86; chest.castShadow = true; g.add(chest);
  cyl(.15, .17, .16, thobe, 0, 2.06, 0, g, 9);
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 5), MAT.white);
    b.position.set(0, 1.94 - i * .17, .335); g.add(b);
  }
  box(.2, .24, .03, thobe, .2, 1.62, .31, g);
  if (opts.bisht) {
    const cloak = new THREE.Mesh(new THREE.CylinderGeometry(.42, .62, 1.7, 12, 1, true, .7, 4.9),
      M(0x2e2418, .9, { side: THREE.DoubleSide }));
    cloak.position.y = 1.14; cloak.castShadow = true; g.add(cloak);
    const trim = new THREE.Mesh(new THREE.TorusGeometry(.43, .035, 6, 20, 4.9), MAT.gold);
    trim.rotation.x = Math.PI / 2; trim.rotation.z = .7; trim.position.y = 1.98; g.add(trim);
  }
  const arms = [];
  [-1, 1].forEach(sd => {
    const sh = new THREE.Group(); sh.position.set(sd * .42, 1.9, 0); g.add(sh);
    cyl(.13, .1, .62, thobe, 0, -.3, 0, sh, 10);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(.105, .03, 6, 12), thobe);
    cuff.rotation.x = Math.PI / 2; cuff.position.y = -.58; sh.add(cuff);
    const el = new THREE.Group(); el.position.y = -.6; sh.add(el);
    cyl(.08, .065, .55, thobe, 0, -.26, 0, el, 7);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(.095, 10, 8), skin);
    hand.scale.set(.85, 1.45, 1); hand.position.y = -.62; el.add(hand);
    for (let fi = 0; fi < 4; fi++) {
      const finger = cyl(.02, .017, .17, skin, -.055 + fi * .037, -.8, .01, el, 5);
      finger.rotation.x = .12;
    }
    sh.rotation.z = sd * .14; el.rotation.x = -.28;
    arms.push({ sh, el });
  });
  const headG = new THREE.Group(); headG.position.y = 2.3; g.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.26, 14, 11), skin);
  head.scale.y = 1.12; head.castShadow = true; headG.add(head);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.05, .16, 6), skin);
  nose.rotation.x = Math.PI / 2; nose.position.set(0, -.03, .27); headG.add(nose);
  [-1, 1].forEach(sd => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.032, 6, 5), MAT.dark);
    eye.position.set(sd * .095, .05, .235); headG.add(eye);
    box(.11, .03, .02, MAT.dark, sd * .095, .13, .24, headG);
  });
  const beard = new THREE.Mesh(new THREE.SphereGeometry(.21, 12, 9), M(0x2a2018));
  beard.scale.set(.88, 1.05, .72); beard.position.set(0, -.19, .09); headG.add(beard);
  box(.2, .05, .05, M(0x2a2018), 0, -.09, .25, headG);            /* شارب */
  [-1, 1].forEach(sd => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), skin);
    ear.scale.set(.5, 1, .8); ear.position.set(sd * .26, -.02, 0); headG.add(ear);
  });
  const shemCol = opts.shemagh ?? (Math.random() < .68 ? 0xc23a30 : 0xfbf7ee);
  const shemMat = new THREE.MeshStandardMaterial({ map: shemaghTex(shemCol), side: THREE.DoubleSide, roughness: .92 });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(.3, 14, 8, 0, Math.PI * 2, 0, 1.25), shemMat);
  cap.position.y = .1; cap.castShadow = true; headG.add(cap);
  const drape = new THREE.Mesh(new THREE.CylinderGeometry(.32, .5, .92, 16, 1, true, 2.2, 4.4), shemMat);
  drape.position.y = -.22; drape.castShadow = true; headG.add(drape);
  [.3, .36].forEach((y, i) => {
    const agal = new THREE.Mesh(new THREE.TorusGeometry(.265 - i * .012, .04, 6, 18), MAT.dark);
    agal.rotation.x = Math.PI / 2; agal.position.y = y; headG.add(agal);
  });
  if (opts.stick) {
    const st = cyl(.032, .032, 1.75, MAT.woodD, .58, .88, .3, g, 5);
    st.rotation.z = .16;
    arms[1].sh.rotation.x = -.5; arms[1].el.rotation.x = -.2;
  }
  g.scale.setScalar(opts.scale ?? (.96 + Math.random() * .09));
  g.userData.parts = { legs, arms, headG };
  parent.add(g);
  if (opts.walk) walkers.push({ g, dir: opts.walk, speed: .9 + Math.random() * .7, phase: Math.random() * 6.28 });
  return g;
}
for (let i = 0; i < 30; i++) {
  const side = i % 2 ? -1 : 1;
  const walking = i < 18;
  person(side * (10.4 + Math.random() * 2.2), -86 + Math.random() * 182,
    i < 15 ? gInv : gFest,
    { walk: walking ? (i % 4 < 2 ? -1 : 1) : 0,
      rot: walking ? (i % 4 < 2 ? Math.PI : 0) : undefined,
      bisht: i === 3 || i === 17 });
}
person(-13, -64, gArena, { bisht: true }); person(13.5, -70, gArena);
person(-12, -90, gArena); person(12.5, -92, gArena, { bisht: true });

/* ---------- الإبل ---------- */
const camels = [];
function camel(parent, opts = {}) {
  const g = new THREE.Group();
  const coat = M(opts.color ?? 0xe6d3ae, .95);
  const coatD = M(new THREE.Color(opts.color ?? 0xe6d3ae).multiplyScalar(.88).getHex(), .95);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.78, 1.7, 6, 12), coat);
  body.rotation.z = Math.PI / 2; body.scale.set(1, 1, .82);
  body.position.y = 2.15; body.castShadow = true; g.add(body);
  const hump = new THREE.Mesh(new THREE.SphereGeometry(.72, 12, 10), coat);
  hump.scale.set(1.05, .95, .8); hump.position.set(-.1, 2.85, 0); hump.castShadow = true; g.add(hump);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(.68, 12, 10), coat);
  chest.position.set(1.15, 2.05, 0); chest.castShadow = true; g.add(chest);
  /* رقبة منحنية على هيئة S */
  const neck = new THREE.Group(); neck.position.set(1.45, 2.35, 0); g.add(neck);
  const n1 = cyl(.3, .42, 1.5, coat, .28, .55, 0, neck, 9); n1.rotation.z = -.5;
  const n2 = cyl(.24, .3, 1.3, coat, .78, 1.35, 0, neck, 9); n2.rotation.z = .22;
  const head = new THREE.Group(); head.position.set(.95, 2.05, 0); neck.add(head);
  const skull = new THREE.Mesh(new THREE.CapsuleGeometry(.3, .55, 5, 10), coat);
  skull.rotation.z = Math.PI / 2 - .25; skull.castShadow = true; head.add(skull);
  const muzzle = box(.62, .34, .4, coatD, .52, -.14, 0, head);
  muzzle.rotation.z = -.2;
  [-1, 1].forEach(s => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(.11, .3, 6), coatD);
    ear.position.set(-.28, .34, s * .2); head.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.07, 7, 6), MAT.dark);
    eye.position.set(.18, .14, s * .27); head.add(eye);
  });
  /* أرجل بمفاصل */
  const legs = [];
  [[.95, .42], [.95, -.42], [-1.05, .42], [-1.05, -.42]].forEach(([lx, lz], idx) => {
    const hip = new THREE.Group(); hip.position.set(lx, 1.85, lz); g.add(hip);
    const upper = cyl(.2, .15, 1.05, coat, 0, -.5, 0, hip, 8);
    const knee = new THREE.Group(); knee.position.y = -1; hip.add(knee);
    cyl(.13, .1, .95, coat, 0, -.45, 0, knee, 8);
    box(.42, .14, .3, coatD, .08, -.95, 0, knee);
    legs.push({ hip, knee, phase: (idx === 0 || idx === 3) ? 0 : Math.PI });
  });
  const tail = cyl(.07, .04, 1.15, coatD, -1.72, 2.2, 0, g, 6);
  tail.rotation.z = .35;
  const tuft = new THREE.Mesh(new THREE.ConeGeometry(.14, .45, 6), MAT.dark);
  tuft.position.set(-1.95, 1.62, 0); tuft.rotation.x = Math.PI; g.add(tuft);
  /* سرج وغطاء مزخرف وشراشيب */
  const saddleColor = opts.saddle ?? 0x1b6b3a;
  const blanket = box(1.5, .16, 1.65, M(saddleColor, .85), -.1, 3.32, 0, g);
  [-1, 1].forEach(s => {
    const flap = box(1.5, .95, .1, M(saddleColor, .85), -.1, 2.85, s * .8, g);
    flap.rotation.x = s * .1;
    box(1.5, .16, .12, MAT.gold, -.1, 2.42, s * .86, g);
    for (let i = 0; i < 6; i++) {
      const t = new THREE.Mesh(new THREE.ConeGeometry(.09, .34, 6),
        M([0xc23a30, 0xe3b959, 0x1b6b3a][i % 3]));
      t.position.set(-.72 + i * .25, 2.18, s * .88); t.rotation.x = Math.PI; g.add(t);
    }
  });
  box(.85, .3, .8, M(0x7a1e1e, .8), -.1, 3.55, 0, g);
  cyl(.3, .34, .3, MAT.woodD, -.1, 3.82, 0, g, 9);
  /* رسن */
  const halter = new THREE.Mesh(new THREE.TorusGeometry(.34, .045, 6, 14), MAT.red);
  halter.position.set(.42, -.05, 0); halter.rotation.y = Math.PI / 2; head.add(halter);
  g.scale.setScalar(opts.scale ?? 1);
  g.userData = { legs, neck, head, tail, speed: opts.speed ?? 1, offset: Math.random() * 6.28 };
  parent.add(g); camels.push(g); return g;
}
/* قافلة المسار: نموذج جمل واقعي خارجي CC0 (Mint) يُستنسخ،
   وتُحرَّك أرجله ورقبته وذيله بشيذر رؤوس على نفس النموذج (لا هيكل عظمي فيه) */
const caravan = [];
const camelUniforms = [];
function animateCamelMaterial(mat, phase, amp) {
  const m = mat.clone();
  const u = { uTime: { value: 0 }, uPhase: { value: phase }, uAmp: { value: amp } };
  camelUniforms.push(u);
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = "uniform float uTime; uniform float uPhase; uniform float uAmp;\n" +
      sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      {
        float ph = uTime * 3.4 + uPhase;
        /* أرجل: أسفل الجسم، مشية الإبل الجانبية (رجلا الجهة معاً) */
        float legW = smoothstep(-0.02, -0.55, position.y);
        if (legW > 0.001 && abs(position.z) > 0.18) {
          float side = position.x > 0.0 ? 0.0 : 3.14159;
          float hipZ = position.z > 0.0 ? 0.48 : -0.58;
          float hipY = -0.05;
          float ang = sin(ph + side) * 0.42 * uAmp * legW;
          float dy = position.y - hipY, dz = position.z - hipZ;
          float ca = cos(ang), sa = sin(ang);
          transformed.y = hipY + dy * ca - dz * sa;
          transformed.z = hipZ + dy * sa + dz * ca;
          /* انثناء الركبة أثناء تقدم الرجل */
          float kneeW = smoothstep(-0.45, -0.92, position.y);
          float kang = max(0.0, sin(ph + side + 1.1)) * 0.5 * uAmp * kneeW;
          float ky = transformed.y + 0.5, kz = transformed.z - hipZ;
          float kca = cos(kang), ksa = sin(kang);
          transformed.y = -0.5 + ky * kca - kz * ksa;
          transformed.z = hipZ + ky * ksa + kz * kca;
          transformed.y += max(0.0, sin(ph + side)) * 0.05 * uAmp * legW;
        }
        /* رقبة ورأس: تمايل أمامي مع الخطو */
        float neckW = smoothstep(0.45, 0.9, position.z) * smoothstep(0.0, 0.5, position.y);
        transformed.z += sin(ph) * 0.045 * uAmp * neckW;
        transformed.y += cos(ph) * 0.03 * uAmp * neckW;
        /* ذيل: تأرجح جانبي */
        float tailW = smoothstep(-0.72, -0.94, position.z);
        transformed.x += sin(uTime * 2.6 + uPhase) * 0.09 * uAmp * tailW;
      }`);
  };
  m.customProgramCacheKey = () => "camel-walk";
  return m;
}
function saddleBlanket(color) {
  /* غطاء سرج ملتصق بالسنام: قبة قماشية تتبع انحناء الظهر وجانبان منسدلان على الجسم */
  const g = new THREE.Group();
  const cloth = M(color, .92), trim = MAT.gold;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), cloth);
  dome.scale.set(.88, .52, .82); dome.position.set(0, 4.62, .3);
  dome.castShadow = true; g.add(dome);
  const pad = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10), M(0x7a1e1e, .9));
  pad.scale.set(.55, .3, .55); pad.position.set(0, 5.02, .3); pad.castShadow = true; g.add(pad);
  [-1, 1].forEach(sd => {
    const flap = box(.09, 1.15, 1.55, cloth, sd * .8, 4.18, .3, g);
    flap.rotation.z = -sd * .3;
    const edge = box(.1, .17, 1.55, trim, sd * .97, 3.66, .3, g);
    edge.rotation.z = -sd * .3;
    for (let k = 0; k < 7; k++) {
      const t = new THREE.Mesh(new THREE.ConeGeometry(.085, .34, 6),
        M([0xc23a30, 0xe3b959, 0x1b6b3a][k % 3], .9));
      t.position.set(sd * 1.0, 3.42, -.38 + k * .225);
      t.rotation.x = Math.PI; g.add(t);
    }
    /* حزام يثبت الغطاء حول البطن */
    const strap = box(.07, 1.7, .16, M(0x5c3418, .9), sd * .86, 3.6, .3, g);
    strap.rotation.z = -sd * .18;
  });
  return g;
}
{
  const draco = new DRACOLoader();
  draco.setDecoderPath("models/draco/");
  const loader = new GLTFLoader(); loader.setDRACOLoader(draco);
  loader.load("models/camel.glb", gltf => {
    const proto = gltf.scene;
    const bb = new THREE.Box3().setFromObject(proto);
    const size = bb.getSize(new THREE.Vector3());
    const scale = 5.4 / Math.max(size.x, size.z);
    /* رأس النموذج عند +z؛ تدويره 180 يجعل وجهه نحو -z أي نحو الساحة ثم البوابة */
    function makeCamel(phase, amp, saddleColor) {
      const g = new THREE.Group();
      const m = proto.clone(true);
      m.traverse(o => {
        if (o.isMesh) {
          o.castShadow = true; o.receiveShadow = true;
          o.material = animateCamelMaterial(o.material, phase, amp);
        }
      });
      m.scale.setScalar(scale);
      m.position.y = -bb.min.y * scale;
      m.rotation.y = Math.PI;
      g.add(m);
      if (saddleColor) g.add(saddleBlanket(saddleColor));
      return g;
    }
    for (let i = 0; i < 10; i++) {
      const g = makeCamel(i * 1.37, 1, [0x1b6b3a, 0xa52a22, 0x7a1e1e][i % 3]);
      g.scale.setScalar(.94 + (i % 3) * .05);
      gTrack.add(g);
      caravan.push({ g, lane: (i % 3 - 1) * 3.6, gap: i * 8.5 });
    }
    [[-4.5, -70, .7], [4, -84, 2.5], [-1.5, -90, 1.3]].forEach(([x, z, r], i) => {
      const g = makeCamel(i * 2.1, .12, [0xa52a22, 0x1b6b3a, 0x7a1e1e][i]);
      g.position.set(x, 0, z); g.rotation.y = r; gArena.add(g);
    });
  }, undefined, err => console.error("CAMEL LOAD", err));
}
window.__loadQueuedModels();
const leader = person(0, 0, gTrack, { stick: true });

/* سلاسل إضاءة فوق الاستثمارية */
{
  const bulbMat = M(0xffd98a, .4, { emissive: 0xffb84d, emissiveIntensity: 2 });
  const bulbGeo = new THREE.SphereGeometry(.14, 7, 6);
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, 400);
  const m4 = new THREE.Matrix4(); let bi = 0;
  for (let z = -74; z <= -2 && bi < 400; z += 12) {
    for (let k = 0; k <= 20 && bi < 400; k++) {
      const x = -17 + k * 1.7, sag = Math.sin(k / 20 * Math.PI) * 1.6;
      m4.setPosition(x, 10.6 - sag, z); bulbs.setMatrixAt(bi++, m4);
    }
  }
  bulbs.count = bi; gInv.add(bulbs);
}

/* ---------- سيارات المسارات الترابية ---------- */
function car(x, z, color, parent) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const paint = M(color, .3, { metalness: .55 });
  const body = box(2.15, .95, 4.9, paint, 0, .92, 0, g);
  box(2.2, .35, 5, paint, 0, .48, 0, g);
  const cabin = box(1.95, .92, 2.7, M(0x22303e, .18, { metalness: .45 }), 0, 1.82, -.25, g);
  box(2.02, .16, 2.85, paint, 0, 2.34, -.25, g);                 /* سقف */
  [-.85, .85].forEach(rx => box(.09, .09, 2.5, MAT.dark, rx, 2.48, -.25, g)); /* قضبان سقف */
  [-1.02, 1.02].forEach(sx => {                                  /* مرايا ومقابض */
    box(.3, .2, .12, paint, sx, 1.72, 1.02, g);
    box(.06, .07, .5, MAT.dark, sx, 1.18, .2, g);
    box(.06, .07, .5, MAT.dark, sx, 1.18, -1.05, g);
  });
  box(1.7, .5, .14, M(0x2a2a2a, .5, { metalness: .4 }), 0, .95, 2.48, g); /* شبك أمامي */
  [-.72, .72].forEach(hx => {
    box(.5, .24, .12, M(0xfff3cf, .25, { emissive: 0xffe9b0, emissiveIntensity: .9 }), hx, 1.12, 2.5, g);
    box(.5, .2, .12, M(0xb02020, .4, { emissive: 0x7a0d0d, emissiveIntensity: .7 }), hx, 1.12, -2.5, g);
  });
  box(1.1, .3, .06, MAT.white, 0, .62, 2.52, g);                 /* لوحة */
  [[-1, 1.62], [1, 1.62], [-1, -1.62], [1, -1.62]].forEach(([wx, wz]) => {
    const w = cyl(.47, .47, .34, M(0x1c1c1c, .9), wx, .47, wz, g, 18);
    w.rotation.z = Math.PI / 2;
    const hub = cyl(.24, .24, .37, M(0xc8ccd0, .35, { metalness: .7 }), wx, .47, wz, g, 12);
    hub.rotation.z = Math.PI / 2;
    const arch = new THREE.Mesh(new THREE.TorusGeometry(.56, .1, 6, 12, Math.PI), paint);
    arch.position.set(wx * 1.02, .5, wz); arch.rotation.y = Math.PI / 2; g.add(arch);
  });
  return g;
}
[[-23.8, -40, 0xf2f2f2], [-23.8, 30, 0xc8ccd0], [23.8, -16, 0x8a2a22], [23.8, 58, 0xf2f2f2], [-23.8, 84, 0x3a4a6b]]
  .forEach(([x, z, c]) => car(x, z, c, scene));

/* ---------- التفاعل: مناطق وكاميرا ونقر ---------- */
const zoneTitle = document.getElementById("zoneTitle");
const zoneText = document.getElementById("zoneText");
const btns = [...document.querySelectorAll("[data-zone]")];
let camAnim = null;
function flyTo(pos, tgt) {
  camAnim = { t0: performance.now(), dur: 1900,
    p0: camera.position.clone(), p1: new THREE.Vector3(...pos),
    g0: controls.target.clone(), g1: new THREE.Vector3(...tgt) };
}
let highlighted = null;
function setHighlight(name) {
  if (highlighted) highlighted.traverse(o => {
    if (o.isMesh && o.material.emissive && o.userData._em !== undefined) {
      o.material = o.userData._mat; }
  });
  highlighted = zoneGroups[name] || null;
  if (highlighted) highlighted.traverse(o => {
    if (o.isMesh && o.material.isMeshStandardMaterial) {
      if (!o.userData._mat) o.userData._mat = o.material;
      const m = o.material.clone();
      m.emissive = new THREE.Color(0xc9962e); m.emissiveIntensity = .14;
      o.material = m; o.userData._em = 1;
    }
  });
}
function selectZone(name, fly = true) {
  const z = ZONES[name]; if (!z) return;
  zoneTitle.textContent = z[0]; zoneText.textContent = z[1];
  btns.forEach(b => b.classList.toggle("active", b.dataset.zone === name));
  setHighlight(name === "overview" ? null : name);
  if (fly) flyTo(z[2], z[3]);
}
btns.forEach(b => b.addEventListener("click", () => selectZone(b.dataset.zone)));

const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let downAt = null;
canvas.addEventListener("pointerdown", e => downAt = [e.clientX, e.clientY]);
canvas.addEventListener("pointerup", e => {
  if (!downAt) return;
  const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]);
  downAt = null; if (moved > 6) return;
  const r = canvas.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hits = ray.intersectObjects(Object.values(zoneGroups), true);
  for (const h of hits) {
    let o = h.object;
    while (o && !o.userData.zone) o = o.parent;
    if (o) { selectZone(o.userData.zone, false); return; }
  }
});

/* ---------- الحجم والرسم ---------- */
const stage = document.getElementById("stage");
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage); resize();

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clock = new THREE.Clock();
let visible = true;
new IntersectionObserver(es => visible = es[0].isIntersecting).observe(stage);

function animate() {
  requestAnimationFrame(animate);
  if (!visible) return;
  const t = clock.getElapsedTime();
  /* تموج الأعلام */
  for (const f of flags) {
    const pos = f.geometry.attributes.position, base = f.userData.base, w = f.userData.w;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], k = (x + w / 2) / w;
      pos.setZ(i, Math.sin(t * 3.2 + f.userData.phase + k * 5) * .34 * k);
    }
    pos.needsUpdate = true;
  }
  /* سير القافلة */
  const span = 178, speed = reduced ? 0 : 2.6;
  camelUniforms.forEach(u => u.uTime.value = reduced ? 0 : t);
  caravan.forEach((c, i) => {
    const d = ((t * speed + c.gap) % span + span) % span;
    const z = 102 - d; /* السير نحو -z: الجادة ثم ساحة الجمهور ثم البوابة */
    c.g.position.set(c.lane, Math.abs(Math.sin(t * 3.4 + i * 1.37)) * .07, z);
    c.g.rotation.y = Math.sin(t * 3.4 + i * 1.37) * .02;
    c.g.rotation.x = Math.sin(t * 3.4 + i * 1.37) * .018;
  });
  /* مشاة الممرات بحركة أرجل وأذرع */
  if (!reduced) for (const w of walkers) {
    w.g.position.z += w.dir * w.speed * Math.min(clock.getDelta ? .016 : .016, .05);
    if (w.g.position.z > 102) w.g.position.z = -92;
    if (w.g.position.z < -92) w.g.position.z = 102;
    const ph = t * 4.4 + w.phase, p = w.g.userData.parts;
    p.legs[0].rotation.x = Math.sin(ph) * .5;
    p.legs[1].rotation.x = Math.sin(ph + Math.PI) * .5;
    p.arms[0].sh.rotation.x = Math.sin(ph + Math.PI) * .38;
    p.arms[1].sh.rotation.x = Math.sin(ph) * .38;
    w.g.position.y = Math.abs(Math.sin(ph)) * .06;
    w.g.rotation.x = .045;
    p.headG.rotation.y = Math.sin(ph * .5) * .14;
    p.arms[0].el.rotation.x = -.3 - Math.max(0, Math.sin(ph + Math.PI)) * .3;
    p.arms[1].el.rotation.x = -.3 - Math.max(0, Math.sin(ph)) * .3;
  }
  if (caravan.length) {
    const lead = caravan[0].g.position;
    leader.position.set(lead.x - 3.2, 0, lead.z - 5.5);
    leader.rotation.y = Math.PI;
  }
  /* حركة أرجل ورقاب الإبل */
  for (const c of camels) {
    const u = c.userData, ph = t * 2.4 * u.speed + u.offset;
    if (!reduced) {
      u.legs.forEach(l => {
        l.hip.rotation.z = Math.sin(ph + l.phase) * .42;
        l.knee.rotation.z = Math.max(0, Math.sin(ph + l.phase + .9)) * .5;
      });
      u.neck.rotation.z = Math.sin(ph * .5) * .05;
      u.head.rotation.z = Math.sin(ph + 1) * .06;
      u.tail.rotation.x = Math.sin(t * 2.8 + u.offset) * .35;
    }
  }
  /* جولة الكاميرا */
  if (camAnim) {
    const p = Math.min(1, (performance.now() - camAnim.t0) / camAnim.dur);
    const e = 1 - Math.pow(1 - p, 3);
    camera.position.lerpVectors(camAnim.p0, camAnim.p1, e);
    controls.target.lerpVectors(camAnim.g0, camAnim.g1, e);
    if (p >= 1) camAnim = null;
  }
  controls.update();
  renderer.render(scene, camera);
}
animate();
