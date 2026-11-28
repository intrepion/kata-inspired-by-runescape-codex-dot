import type { State, Point } from "./game.js";
type Pick = {id:string;x?:never;y?:never}|(Point & {id?:never});
import * as THREE from "three";
import { NODES, SIZE, level } from "./game.js";
const colors = {
  grass: 0x77906a,
  grass2: 0x849b73,
  sand: 0xcebd91,
  stone: 0x82918a,
  bark: 0x64513d,
  leaf: 0x315f4a,
  leaf2: 0x487c57,
  water: 0x528e96,
};
export function createScene(host:HTMLElement,onClick:(pick:Pick)=>void,onHover:(id:string|null)=>void) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xb9d0c4);
  scene.fog = new THREE.Fog(0xb9d0c4, 65, 120);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(host.clientWidth, host.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0xb9d0c4);
  host.append(renderer.domElement);
  renderer.domElement.setAttribute(
    "aria-label",
    "3D Embervale. Click the ground to walk, or an object to interact.",
  );
  renderer.domElement.setAttribute("role", "img");
  const camera = new THREE.OrthographicCamera(-20, 20, 15, -15, 0.1, 150);
  let angle = 0.76,
    zoom = 1,
    target = new THREE.Vector3(17, 0, 14);
  const hemisphere = new THREE.HemisphereLight(0xfff6dc, 0x465d52, 2.4);
  scene.add(hemisphere);
  const sun = new THREE.DirectionalLight(0xffe9bc, 3.3);
  sun.position.set(-6, 30, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -30,
    right: 30,
    top: 30,
    bottom: -30,
    near: 0.5,
    far: 70,
  });
  sun.shadow.bias = -0.001;
  sun.target.position.set(15, 0, 14);
  scene.add(sun, sun.target);
  const matCache = new Map<string,THREE.MeshStandardMaterial>();
  function mat(c:number, rough = 1) {
    const k = c + ":" + rough;
    if (!matCache.has(k))
      matCache.set(
        k,
        new THREE.MeshStandardMaterial({ color: c, roughness: rough }),
      );
    return matCache.get(k)!;
  }
  const boxGeo = new THREE.BoxGeometry(1, 1, 1),
    sphereGeo = new THREE.IcosahedronGeometry(1, 0),
    cylGeo = new THREE.CylinderGeometry(1, 1, 1, 7);
  function mesh(geo:THREE.BufferGeometry,color:number,x:number,y:number,z:number,sx=1,sy=1,sz=1,parent:THREE.Object3D=scene) {
    const m = new THREE.Mesh(geo, mat(color));
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function box(c:number,x:number,y:number,z:number,sx:number,sy:number,sz:number,p?:THREE.Object3D) {
    return mesh(boxGeo, c, x, y, z, sx, sy, sz, p);
  }
  function rock(c:number,x:number,y:number,z:number,sx:number,sy:number,sz:number,p?:THREE.Object3D) {
    return mesh(sphereGeo, c, x, y, z, sx, sy, sz, p);
  }
  function cyl(c:number,x:number,y:number,z:number,r:number,h:number,p?:THREE.Object3D) {
    return mesh(cylGeo, c, x, y, z, r, h, r, p);
  }
  const ground = box(colors.grass, 17.5, -0.45, 13.5, 36, 0.9, 28);
  ground.userData.ground = true;
  box(0x6b8273, 17.5, -1, 13.5, 36, 1, 28);
  const tiles = new THREE.InstancedMesh(boxGeo, mat(colors.grass2), 36 * 28);
  let ti = 0;
  const matrix = new THREE.Matrix4();
  for (let x = 0; x < 36; x++)
    for (let y = 0; y < 28; y++) {
      matrix.compose(
        new THREE.Vector3(x, -0.015, y),
        new THREE.Quaternion(),
        new THREE.Vector3(0.96, 0.05, 0.96),
      );
      tiles.setMatrixAt(ti++, matrix);
    }
  tiles.receiveShadow = true;
  scene.add(tiles);
  const water = box(colors.water, 26, 0.03, 13.5, 3.5, 0.1, 28);
  water.material = new THREE.MeshStandardMaterial({
    color: colors.water,
    roughness: 0.25,
    metalness: 0.15,
    transparent: true,
    opacity: 0.9,
  });
  for (let x = 25; x <= 27; x++) {
    box(0xb0996d, x, 0.25, 13.5, 0.96, 0.35, 2.2);
    for (const z of [12.4, 14.6]) {
      box(0x806744, x, 0.7, z, 0.85, 0.13, 0.1);
      if (x !== 26) box(0x695940, x, 0.5, z, 0.14, 1, 0.14);
    }
  }
  for (let x = 7; x < 25; x++) box(colors.sand, x, 0.025, 14, 1, 0.06, 2);
  for (let z = 9; z < 24; z++) box(colors.sand, 16, 0.028, z, 2, 0.07, 1);
  for (let x = 12; x <= 20; x++) box(colors.sand, x, 0.025, 10, 1, 0.06, 2);
  for (let z = 15; z <= 23; z++) box(colors.sand, 11, 0.025, z, 1.2, 0.06, 1);
  for (let x = 27; x < 33; x++) box(0xb5ad85, x, 0.025, 14, 1, 0.07, 1.2);
  function tree(x:number,z:number,scale=1,p:THREE.Object3D=scene,oak=false) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);
    p.add(g);
    cyl(colors.bark, 0, 1, 0, 0.15, 2, g);
    rock(oak ? 0x6b7e42 : colors.leaf, 0, 2.6, 0, 1.1, 1.35, 1, g);
    rock(colors.leaf2, -0.5, 2.3, 0.15, 0.9, 0.85, 0.85, g);
    rock(oak ? 0x839153 : 0x578060, 0.5, 2.7, -0.2, 0.7, 0.9, 0.75, g);
    return g;
  }
  for (const [x, z, s] of [
    [2, 4, 1.2],
    [3, 13, 0.8],
    [4, 20, 1.1],
    [3, 24, 1.3],
    [8, 4, 0.9],
    [10, 3, 1.1],
    [23, 4, 1],
    [22, 6, 0.9],
    [23, 9, 0.8],
    [31, 3, 1.2],
    [33, 6, 1],
    [34, 20, 1.3],
    [30, 24, 0.9],
    [6, 25, 0.7],
    [2, 17, 0.6],
  ])
    tree(x, z, s);
  function building(x:number,z:number,w:number,d:number,roofColor:number) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    scene.add(g);
    box(0xe7ddbc, 0, 1, 0, w, 2, d, g);
    for (const a of [-1, 1]) {
      box(0x665a45, a * (w / 2 - 0.08), 1, 0, 0.12, 2.1, d + 0.05, g);
      box(0x665a45, 0, 0.5, a * (d / 2 + 0.02), w, 0.1, 0.08, g);
    }
    box(0x77664d, 0, 0.65, d / 2 + 0.03, 0.7, 1.3, 0.08, g);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1, 1.6, 4),
      mat(roofColor),
    );
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(w * 0.78, 1, d * 0.78);
    roof.position.y = 2.65;
    roof.castShadow = true;
    g.add(roof);
    box(0x8a8b7b, w * 0.25, 2.8, -d * 0.2, 0.5, 1.5, 0.5, g);
    for (const a of [-1, 1])
      box(0x375760, a * w * 0.28, 1.25, d / 2 + 0.06, 0.45, 0.6, 0.08, g);
    return g;
  }
  building(12.5, 7, 3.7, 2.8, 0x597475);
  building(19.5, 7, 3.8, 2.8, 0x956c50);
  // A tiny gatehouse, boundary stones, flower beds and sunlit village details.
  for (let i = 0; i < 18; i++) {
    const x = 2 + ((i * 7) % 31),
      z = 2 + ((i * 11) % 24);
    if (x >= 24 && x <= 28) continue;
    rock(0x889283, x, 0.1, z, 0.2, 0.2, 0.3);
  }
  for (const [x, z] of [
    [14, 9],
    [11, 9],
    [18, 9],
    [21, 9],
  ]) {
    box(0x624d39, x, 0.2, z, 0.7, 0.4, 0.7);
    for (let i = 0; i < 3; i++)
      rock(
        i % 2 ? 0xd0aa69 : 0xd1c6aa,
        x + (i - 1) * 0.2,
        0.65,
        z,
        0.15,
        0.3,
        0.15,
      );
  }
  for (let z = 19; z < 24; z++) {
    for (let x = 28; x <= 29; x++) {
      const post = box(0x8c7550, x, 0.5, z, 0.12, 0.9, 0.12);
      post.rotation.z = 0.08;
    }
    box(0x8c7550, 28.5, 0.6, z, 1, 0.1, 0.12);
  }
  function human(x:number,z:number,color = 0x556f80) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    cyl(color, 0, 0.65, 0, 0.22, 0.65, g);
    rock(0xd8b88e, 0, 1.23, 0, 0.22, 0.25, 0.22, g);
    box(0x514c40, -0.12, 0.2, 0, 0.15, 0.4, 0.18, g);
    box(0x514c40, 0.12, 0.2, 0, 0.15, 0.4, 0.18, g);
    box(0xc6b27d, 0, 0.96, 0, 0.5, 0.1, 0.3, g);
    scene.add(g);
    return g;
  }
  function label(text:string,x:number,y:number,z:number) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 96;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "rgba(21,45,42,.86)";
    ctx.roundRect(0, 5, 512, 80, 18);
    ctx.fill();
    ctx.fillStyle = "#f0e4c5";
    ctx.font = "600 34px Georgia";
    ctx.textAlign = "center";
    ctx.fillText(text, 256, 58);
    const tex = new THREE.CanvasTexture(c);
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthTest: false,
      }),
    );
    sp.position.set(x, y, z);
    sp.scale.set(4.2, 0.79, 1);
    sp.renderOrder = 3;
    scene.add(sp);
    return sp;
  }
  label("VALLEY BANK", 12.5, 4.8, 7);
  label("GENERAL STORE", 19.5, 4.8, 7);
  label("EMBERWATER", 27, 1, 21);
  label("THE LOWLANDS", 31, 1.3, 6);
  const objects = new Map<string,THREE.Group>(),
    pickables:THREE.Object3D[] = [],
    hits:{sprite:THREE.Sprite;until:number}[] = [];
  let renderedTick = -1;
  for (const n of NODES) {
    let g = new THREE.Group();
    g.position.set(n.x, 0, n.y);
    scene.add(g);
    if (n.kind === "tree" || n.kind === "oak") {
      scene.remove(g);
      g = tree(n.x, n.y, n.kind === "oak" ? 1.3 : 1, scene, n.kind === "oak");
    } else if (n.kind === "copper" || n.kind === "tin") {
      rock(0x667c78, 0, 0.45, 0, 0.85, 0.65, 0.75, g);
      for (let i = 0; i < 4; i++)
        rock(
          n.kind === "copper" ? 0xc78958 : 0xbdc4c1,
          Math.sin(i * 2) * 0.5,
          0.63,
          Math.cos(i * 2) * 0.4,
          0.22,
          0.2,
          0.18,
          g,
        );
    } else if (n.kind === "npc") {
      scene.remove(g);
      g = human(n.x, n.y, 0x946149);
      rock(0xd6be73, 0, 1.85, 0, 0.12, 0.2, 0.12, g);
    } else if (n.kind === "rat") {
      rock(0x8d8172, 0, 0.25, 0, 0.42, 0.25, 0.6, g);
      rock(0x9e8c79, 0, 0.27, 0.5, 0.25, 0.22, 0.23, g);
      box(0xc39a86, 0, 0.1, -0.6, 0.08, 0.08, 0.65, g);
    } else if (n.kind === "goblin") {
      scene.remove(g);
      g = human(n.x, n.y, 0x795c45);
      rock(0x78915b, 0, 1.25, 0, 0.32, 0.3, 0.27, g);
      for (const x of [-0.34, 0.34])
        rock(0x78915b, x, 1.27, 0, 0.16, 0.14, 0.1, g);
      box(0x786747, 0.35, 0.6, 0, 0.14, 1, 0.15, g);
    } else if (n.kind === "furnace") {
      box(0x6b7671, 0, 0.8, 0, 1.7, 1.6, 1.3, g);
      box(0x333e36, 0, 0.6, 0.67, 0.8, 0.7, 0.07, g);
      rock(0xed9b42, 0, 0.45, 0.72, 0.35, 0.22, 0.06, g);
      cyl(0x758078, 0, 1.9, 0, 0.5, 1.2, g);
    } else if (n.kind === "anvil") {
      box(0x775d41, 0, 0.3, 0, 0.7, 0.6, 0.6, g);
      box(0x505f60, 0, 0.7, 0, 1, 0.3, 0.5, g);
      box(0x5a6968, 0.55, 0.71, 0, 0.5, 0.17, 0.28, g);
    } else if (n.kind === "range") {
      box(0x8b8066, 0, 0.45, 0, 1.3, 0.9, 1, g);
      for (let i = 0; i < 3; i++)
        box(0x393f37, 0, 0.95, (i - 1) * 0.25, 1.2, 0.05, 0.06, g);
      rock(0xf3a54a, 0, 0.65, 0.45, 0.4, 0.22, 0.1, g);
    } else if (n.kind === "fish") {
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.3 + i * 0.17, 0.025, 5, 24),
          mat(0xd3e5d6),
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0.65, 0.13, 0);
        g.add(ring);
      }
      box(0xb49564, -0.2, 0.15, 0, 0.8, 0.22, 0.8, g);
    } else if (n.kind === "altar") {
      box(0xa8ad91, 0, 0.5, 0, 1.6, 1, 1, g);
      rock(0xe1cf92, 0, 1.4, 0, 0.25, 0.5, 0.25, g);
    } else if (n.kind === "bank") {
      box(0x876949, 0, 0.5, 0, 1.3, 0.8, 0.7, g);
      box(0xbd9f58, 0, 0.52, 0.37, 0.18, 0.3, 0.04, g);
    } else if (n.kind === "shop") {
      box(0x9e8255, 0, 0.4, 0, 1.4, 0.7, 0.7, g);
      for (let i = 0; i < 3; i++)
        rock(0xbe994d, (i - 1) * 0.3, 0.85, 0, 0.18, 0.17, 0.17, g);
    }
    g.traverse((o) => {
      o.userData.nodeId = n.id;
      if (o.isMesh) pickables.push(o);
    });
    objects.set(n.id, g);
  }
  const player = human(16, 17, 0x344f5b);
  box(0xc99b51, 0, 0.75, -0.23, 0.4, 0.5, 0.12, player);
  box(0xc1c9be, 0.32, 0.62, 0.1, 0.08, 0.65, 0.08, player);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 0.6, 32),
    new THREE.MeshBasicMaterial({ color: 0xf0cc79, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.13;
  scene.add(ring);
  const marker = ring.clone();
  marker.material = marker.material.clone();
  marker.material.color.set(0xf7e6aa);
  marker.visible = false;
  scene.add(marker);
  const flame = new THREE.Group();
  scene.add(flame);
  box(0x644633, 0, 0.15, 0, 0.7, 0.2, 0.2, flame);
  rock(0xf5ad4c, 0, 0.5, 0, 0.27, 0.55, 0.27, flame);
  flame.visible = false;
  const loot = rock(0xe6c777, 0, 0.2, 0, 0.25, 0.25, 0.25);
  loot.visible = false;
  const ray = new THREE.Raycaster(),
    pointer = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
    hit = new THREE.Vector3();
  function pick(e:MouseEvent):Pick|null {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      (-(e.clientY - r.top) / r.height) * 2 + 1,
    );
    ray.setFromCamera(pointer, camera);
    const found = ray
      .intersectObjects(pickables, false)
      .find(
        (a) =>
          a.object.parent!.visible &&
          objects.get(a.object.userData.nodeId!)?.visible,
      );
    if (found) return { id: found.object.userData.nodeId! };
    if (ray.ray.intersectPlane(groundPlane, hit))
      return { x: Math.round(hit.x), y: Math.round(hit.z) };
    return null;
  }
  renderer.domElement.addEventListener("click", (e) => {
    const p = pick(e);
    if (p) onClick(p);
  });
  renderer.domElement.addEventListener("pointermove", (e) => {
    const p = pick(e);
    onHover(p?.id || null);
    renderer.domElement.style.cursor = p?.id ? "pointer" : "crosshair";
  });
  renderer.domElement.addEventListener("pointerleave", () => onHover(null));
  renderer.domElement.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      zoom = THREE.MathUtils.clamp(zoom + e.deltaY * 0.001, 0.65, 1.6);
      resize();
    },
    { passive: false },
  );
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    renderer.setSize(w, h);
    const span = 16 * zoom;
    camera.left = (-span * w) / h;
    camera.right = (span * w) / h;
    camera.top = span;
    camera.bottom = -span;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  return {
    renderer,
    rotate: (dir:number) => {
      angle += dir * 0.25;
    },
    zoom: (dir:number) => {
      zoom = THREE.MathUtils.clamp(zoom + dir * 0.15, 0.65, 1.6);
      resize();
    },
    frame(s:State,dt:number,time:number) {
      player.position.x = THREE.MathUtils.damp(
        player.position.x,
        s.p.x,
        10,
        dt,
      );
      player.position.z = THREE.MathUtils.damp(
        player.position.z,
        s.p.y,
        10,
        dt,
      );
      player.position.y = s.path.length ? Math.sin(time * 12) * 0.035 : 0;
      const pos = new THREE.Vector3(s.p.x, 0, s.p.y);
      target.lerp(pos, 0.015);
      target.x = THREE.MathUtils.clamp(target.x, 13, 22);
      target.z = THREE.MathUtils.clamp(target.z, 10, 18);
      camera.position.set(
        target.x + Math.sin(angle) * 30,
        30,
        target.z + Math.cos(angle) * 30,
      );
      camera.lookAt(target);
      ring.position.set(player.position.x, 0.13, player.position.z);
      for (const n of NODES) {
        const obj = objects.get(n.id)!,
          depleted = s.nodes[n.id].respawn > s.tick;
        obj.visible = !(n.hp && depleted);
        obj.scale.y = depleted && !n.hp ? 0.17 : 1;
        if (n.kind === "oak" && !depleted) obj.scale.y = 1.3;
        if (n.hp) obj.rotation.y = Math.atan2(s.p.x - n.x, s.p.y - n.y);
      }
      if (s.selected) {
        const n = NODES.find((n) => n.id === s.selected);
        marker.visible = !!n;
        if (n) marker.position.set(n.x, 0.14, n.y);
      } else marker.visible = false;
      flame.visible = !!s.fire && s.fire.until > s.tick;
      if (flame.visible) {
        flame.position.set(s.fire!.x, 0, s.fire!.y);
        flame.scale.y = 1 + Math.sin(time * 10) * 0.1;
      }
      loot.visible = !!s.loot;
      if (s.loot) {
        loot.position.set(s.loot.x, 0.4 + Math.sin(time * 3) * 0.1, s.loot.y);
        loot.rotation.y = time;
      }
      if (renderedTick !== s.tick) {
        renderedTick = s.tick;
        for (const event of s.events) {
          if (event.kind !== "hit" && event.kind !== "hurt") continue;
          const c = document.createElement("canvas");
          c.width = 96;
          c.height = 96;
          const ctx = c.getContext("2d")!;
          ctx.fillStyle = event.text === "0" ? "#46788a" : "#a54f40";
          ctx.beginPath();
          ctx.arc(48, 48, 35, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fff1cf";
          ctx.font = "bold 42px Arial";
          ctx.textAlign = "center";
          ctx.fillText(event.text, 48, 63);
          const texture = new THREE.CanvasTexture(c);
          const sprite = new THREE.Sprite(
            new THREE.SpriteMaterial({
              map: texture,
              transparent: true,
              depthTest: false,
            }),
          );
          sprite.scale.set(0.8, 0.8, 1);
          sprite.position.set(event.x, 1.8, event.y);
          sprite.renderOrder = 6;
          scene.add(sprite);
          hits.push({ sprite, until: time + 1.5 });
        }
      }
      for (let i = hits.length - 1; i >= 0; i--) {
        const h = hits[i];
        h.sprite.position.y += dt * 0.25;
        h.sprite.material.opacity = Math.min(1, (h.until - time) * 2);
        if (time > h.until) {
          scene.remove(h.sprite);
          h.sprite.material.map.dispose();
          h.sprite.material.dispose();
          hits.splice(i, 1);
        }
      }
      const foe = NODES.find((n) => n.id === s.action?.id && n.hp);
      if (foe) {
        player.rotation.y = Math.atan2(foe.x - s.p.x, foe.y - s.p.y);
        player.rotation.z = Math.sin(time * 7) * 0.04;
      } else player.rotation.z = 0;
      renderer.render(scene, camera);
    },
    dispose() {
      observer.disconnect();
      renderer.dispose();
    },
  };
}
