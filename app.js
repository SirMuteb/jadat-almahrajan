import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const REGIONS = {
  gate: ["البوابة الرئيسية", "مدخل رئيسي يستقبل الزوار ويعلن هوية الجادة، بتصميم مستوحى من الطابع النجدي، وهو منشأة مؤقتة قابلة للفك والتركيب وإعادة الاستخدام في المواسم اللاحقة. ترتبط البوابة مباشرة بساحة الجمهور وبوابة خروج المنقيات."],
  arena: ["ساحة الجمهور", "مدرجات مؤقتة تستوعب أعداداً كبيرة لمتابعة المسيرات والفعاليات، وتضم مدرجاً مستقلاً للوفود الإعلامية والزوار والمهتمين بالموروث. تُستثمر الساحة أيضاً في مزادات الإبل والفعاليات التراثية والبرامج الجماهيرية خارج أوقات المسيرات."],
  ceremonial: ["الجادة الاحتفالية — ٥٠٠ متر", "النصف الأول من الجادة، مخصص لمسيرات الإبل والمشهد الاحتفالي فقط، تصطف على جانبيه الأعلام، ويخلو تماماً من الأكشاك والمحلات وأي نشاط تجاري أو استثماري."],
  investment: ["الجادة الاستثمارية — ٥٠٠ متر", "النصف الثاني من الجادة، يحتضن المواقع التجارية والخدمية خلف ممرات المشاة على جانبي المسار: أكشاك ومقاهٍ ومطاعم ومحلات بتصاميم مؤقتة متناسقة مع بيئة المهرجان، تخدم الزوار طوال ساعات التشغيل."],
  track: ["مسار الإبل — المسار المركزي", "مسار متصل بطول ١٠٠٠ متر عبر النصفين دون انقطاع، مخصص حصرياً لمسير المنقيات ومرافقيها أثناء العرض. لا يُسمح للجمهور أو المشاة أو المركبات بالدخول إليه، فيفصل حركة الإبل فصلاً كاملاً عن بقية الحركات."],
  walkways: ["ممرات المشاة", "ممرّان على جانبي المسار المركزي يمتدان بطول الجادة كاملاً، يفصلهما سياج قصير عن مسار الإبل، فيتنقل الزوار ويشاهدون المسيرات عن قرب بأمان. وخلفهما في النصف الاستثماري المواقع التجارية، ثم مسارات ترابية خارجية للمركبات بتربة معالجة تحدّ من الغبار."]
};

const container = document.getElementById("scene");
const panelTitle = document.getElementById("panel-title");
const panelText = document.getElementById("panel-text");
const buttons = [...document.querySelectorAll("[data-region]")];
let highlight = () => {};

function selectRegion(id) {
  const r = REGIONS[id];
  if (!r) return;
  panelTitle.textContent = r[0];
  panelText.textContent = r[1];
  buttons.forEach((b) => b.classList.toggle("active", b.dataset.region === id));
  highlight(id);
}
buttons.forEach((b) => b.addEventListener("click", () => selectRegion(b.dataset.region)));

try { init(); } catch (e) {
  container.hidden = true;
  document.getElementById("scene-fallback").hidden = false;
}

function init() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xefe3cb, 160, 300);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 500);
  camera.position.set(-44, 46, 84);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(6, 0, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 25;
  controls.maxDistance = 190;
  controls.maxPolarAngle = Math.PI * 0.49;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  controls.autoRotate = !reduced;
  controls.autoRotateSpeed = 0.3;
  controls.addEventListener("start", () => { controls.autoRotate = false; });

  scene.add(new THREE.HemisphereLight(0xfff6e3, 0xcbb28a, 0.95));
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.9);
  sun.position.set(-40, 70, 35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -90;
  sun.shadow.camera.right = 90;
  sun.shadow.camera.top = 65;
  sun.shadow.camera.bottom = -65;
  scene.add(sun);

  const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, metalness: 0 });
  const groups = {};
  for (const id of Object.keys(REGIONS)) {
    groups[id] = new THREE.Group();
    scene.add(groups[id]);
  }
  function add(group, mesh, x, y, z) {
    mesh.position.set(x || 0, y || 0, z || 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  const box = (w, h, d, c) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
  const cyl = (rt, rb, h, c, seg) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), mat(c));

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(280, 160), mat(0xe6d5b3));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(6, -0.06, 0);
  ground.receiveShadow = true;
  scene.add(ground);

  // Central camel track, x from -50 to 50
  add(groups.track, box(100, 0.18, 7, 0xd9bd8f), 0, 0.09, 0);
  for (const s of [-1, 1]) add(groups.track, box(100, 0.24, 0.35, 0x6d1f24), 0, 0.12, s * 3.7);

  // Walkways, low fence, outer dirt vehicle tracks
  for (const s of [-1, 1]) {
    add(groups.walkways, box(100, 0.14, 4.4, 0xcdb894), 0, 0.07, s * 6.2);
    add(groups.walkways, box(100, 0.1, 5.5, 0xbf9f72), 0, 0.05, s * 15.5);
    for (let x = -49; x <= 49; x += 4) {
      add(groups.walkways, cyl(0.09, 0.09, 1.1, 0x8a6b48, 6), x, 0.55, s * 4.1);
    }
    add(groups.walkways, box(100, 0.12, 0.12, 0x8a6b48), 0, 1.05, s * 4.1);
  }

  // Ceremonial half: flags on poles, x from -48 to -2
  const flagColors = [0x1d5c3a, 0x6d1f24, 0xf3ead9];
  for (let i = 0; i < 12; i++) {
    const x = -48 + i * 4.2;
    for (const s of [-1, 1]) {
      add(groups.ceremonial, cyl(0.09, 0.11, 7, 0x7a5c3e, 6), x, 3.5, s * 9.2);
      const flag = add(groups.ceremonial, box(2.1, 1.25, 0.08, flagColors[i % 3]), x + 1.05, 6.2, s * 9.2);
      flag.rotation.y = s * 0.25;
    }
  }
  add(groups.ceremonial, box(50, 0.1, 2.2, 0xe2cfa4), -25, 0.05, -9.2);
  add(groups.ceremonial, box(50, 0.1, 2.2, 0xe2cfa4), -25, 0.05, 9.2);

  // Investment half: small shops behind walkways, x from 4 to 46
  const shopColors = [0xf0e2c8, 0xe7d3ae, 0xdcc39a, 0xf5ecd9];
  for (let i = 0; i < 7; i++) {
    const x = 5 + i * 6.4;
    for (const s of [-1, 1]) {
      const h = 3 + (i % 3) * 0.7;
      add(groups.investment, box(5, h, 4.2, shopColors[i % 4]), x, h / 2, s * 11.4);
      add(groups.investment, box(5.5, 0.35, 4.7, 0x6d1f24), x, h + 0.18, s * 11.4);
      add(groups.investment, box(3.6, 0.14, 1.5, 0xa9743f), x, 2.1, s * 8.9);
      add(groups.investment, box(1.4, 2, 0.15, 0x4c3a2c), x, 1, s * 9.25);
    }
  }

  // Main gate at x = 54
  for (const s of [-1, 1]) {
    add(groups.gate, box(3.2, 11, 3.2, 0xe7d3ae), 54, 5.5, s * 6.4);
    add(groups.gate, box(3.9, 1, 3.9, 0x6d1f24), 54, 11.4, s * 6.4);
    const finial = add(groups.gate, cyl(0.02, 0.85, 2.2, 0xa9743f, 4), 54, 13, s * 6.4);
    finial.rotation.y = Math.PI / 4;
  }
  add(groups.gate, box(2.6, 2.4, 16.4, 0xdfc69c), 54, 10.2, 0);
  add(groups.gate, box(3, 0.7, 17.2, 0x6d1f24), 54, 11.7, 0);

  // Audience arena stands beyond the gate, both sides
  for (const s of [-1, 1]) {
    for (let row = 0; row < 5; row++) {
      add(groups.arena, box(20, 0.9, 1.7, row % 2 ? 0xdcc39a : 0xe7d3ae),
        66, 0.45 + row * 0.9, s * (10.5 + row * 1.7));
    }
    add(groups.arena, box(20, 0.3, 9.5, 0x6d1f24), 66, 5.6, s * 13.8);
    for (const dx of [-9, 0, 9]) add(groups.arena, cyl(0.14, 0.14, 5.4, 0x7a5c3e, 6), 66 + dx, 2.7, s * 17.6);
  }
  add(groups.arena, box(22, 0.16, 15, 0xd9bd8f), 66, 0.08, 0);

  // Simplified camels on the track
  function camel(x, z, scale, tint) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.85, 1.7, 4, 10), mat(tint));
    body.rotation.z = Math.PI / 2;
    body.position.y = 2.15;
    g.add(body);
    const hump = new THREE.Mesh(new THREE.SphereGeometry(0.72, 10, 8), mat(tint));
    hump.scale.set(1, 0.95, 0.8);
    hump.position.set(-0.15, 2.95, 0);
    g.add(hump);
    const neck = cyl(0.3, 0.42, 1.9, tint, 8);
    neck.position.set(1.65, 3, 0);
    neck.rotation.z = -0.65;
    g.add(neck);
    const head = box(1.05, 0.45, 0.45, tint);
    head.position.set(2.45, 3.85, 0);
    head.rotation.z = -0.25;
    g.add(head);
    for (const lx of [-1.05, 1.05]) for (const lz of [-0.42, 0.42]) {
      const leg = cyl(0.16, 0.13, 1.9, tint, 6);
      leg.position.set(lx, 0.95, lz);
      g.add(leg);
    }
    const saddle = box(1.1, 0.22, 1.15, 0x6d1f24);
    saddle.position.set(-0.15, 3.35, 0);
    g.add(saddle);
    g.position.set(x, 0.18, z);
    g.scale.setScalar(scale);
    g.traverse((o) => { o.castShadow = true; });
    groups.track.add(g);
  }
  const tints = [0xb98a56, 0xa87a48, 0xc79a63, 0x9c6f3f];
  const spots = [[-40, 0.8], [-31, -0.9], [-21, 0.6], [-11, -0.7], [2, 0.8], [14, -0.8], [27, 0.7], [39, -0.6]];
  spots.forEach((s, i) => camel(s[0], s[1], 0.92 + (i % 3) * 0.08, tints[i % 4]));

  // Highlight selected region
  highlight = (id) => {
    for (const [gid, group] of Object.entries(groups)) {
      group.traverse((o) => {
        if (o.isMesh && o.material && o.material.emissive) {
          o.material = o.material.clone();
          o.material.emissive = new THREE.Color(gid === id ? 0x5a2a12 : 0x000000);
          o.material.emissiveIntensity = gid === id ? 0.55 : 0;
        }
      });
    }
  };

  // Picking (ignore drags)
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downX = 0, downY = 0;
  renderer.domElement.addEventListener("pointerdown", (e) => { downX = e.clientX; downY = e.clientY; });
  renderer.domElement.addEventListener("pointerup", (e) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(Object.values(groups), true);
    if (!hits.length) return;
    let node = hits[0].object;
    while (node && !Object.values(groups).includes(node)) node = node.parent;
    if (node) {
      const id = Object.keys(groups).find((k) => groups[k] === node);
      if (id) selectRegion(id);
    }
  });

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  renderer.setAnimationLoop(() => {
    controls.update();
    renderer.render(scene, camera);
  });
}
