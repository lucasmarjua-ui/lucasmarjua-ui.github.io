import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { DOG_FRAMES } from './Pixel';

// Byte, the site's dachshund, as a 3D voxel model and the visitor's guide.
// In the hero he stands on a block platform next to Lucas's introduction and looks at the pointer.
// Once the hero scrolls away he hops into the corner (the #byte-guide anchor) and walks along
// with the page: legs trot while you scroll, he turns round when you scroll back up, and wags
// his tail when you stop. Rendered at half resolution so it stays pixel art.

const COLORS: Record<string, string> = { o: '#e5804f', d: '#9a4f2c', k: '#141412', w: '#f3d9b8' };
const PIXEL = 2; // CSS pixels per rendered pixel on the hero platform (the guide is drawn sharp)
const MODEL_W = 19; // model footprint in world units, with margin, used to fit anchors
const MODEL_H = 14;

type Voxel = { base: THREE.Vector3; leg: number; tail: number; head: boolean };

function buildVoxels() {
  const rows = DOG_FRAMES[0];
  const height = rows.length;
  const width = Math.max(...rows.map((r) => r.length));
  const voxels: Voxel[] = [];
  const colors: THREE.Color[] = [];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const key = rows[y][x];
      if (!COLORS[key]) continue;
      const isLeg = y >= height - 2;
      const isTail = x <= 2 && y >= 4 && y <= 6;
      const depths = isLeg ? [-1, 1] : isTail ? [0] : [-1, 0, 1];
      for (const z of depths) {
        const c = key === 'k' && !isLeg && z === 0 ? 'o' : key;
        // Four legs: back/front pairs, left/right sides.
        const leg = isLeg ? (x < width / 2 ? 0 : 2) + (z < 0 ? 0 : 1) : -1;
        voxels.push({
          base: new THREE.Vector3(x - width / 2 + 0.5, height / 2 - y - 0.5, z),
          leg,
          tail: isTail ? 3 - x : 0,
          head: x >= 10 && y <= 4,
        });
        colors.push(new THREE.Color(COLORS[c]));
      }
    }
  }
  return { voxels, colors };
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};
const easeOutBack = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
// Trot: diagonal legs move together.
const LEG_PHASE = [0, Math.PI, Math.PI, 0];

export default function VoxelDog({ reduced }: { reduced: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ready = (state: string) => {
      document.documentElement.dataset.byte = state;
      window.dispatchEvent(new Event('lm:byte-ready'));
    };

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'low-power' });
    } catch {
      ready('none');
      return; // No WebGL: the page works the same without the 3D dog.
    }
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
    camera.position.set(0, 0, 60);

    scene.add(new THREE.HemisphereLight(0xfff1e0, 0x1a1b18, 1.4));
    const key = new THREE.DirectionalLight(0xffe6cc, 2.2);
    key.position.set(-8, 14, 12);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x4ade80, 2.4);
    rim.position.set(10, 4, -14);
    scene.add(rim);

    const { voxels, colors } = buildVoxels();
    const geometry = new THREE.BoxGeometry(0.94, 0.94, 0.94);
    const material = new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0.05, flatShading: true });
    const mesh = new THREE.InstancedMesh(geometry, material, voxels.length);
    colors.forEach((c, i) => mesh.setColorAt(i, c));
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    const dog = new THREE.Group();
    const body = new THREE.Group(); // bobs and turns inside `dog`, which only moves and scales
    body.add(mesh);
    dog.add(body);
    scene.add(dog);

    // Hero platform: a slab of dark blocks under the paws, gone once Byte becomes the guide.
    const slabCols = 16;
    const slabRows = 6;
    const slabMat = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true, transparent: true });
    const slab = new THREE.InstancedMesh(geometry, slabMat, slabCols * slabRows);
    const tmp = new THREE.Object3D();
    for (let i = 0; i < slabCols * slabRows; i++) {
      const cx = i % slabCols;
      const cz = Math.floor(i / slabCols);
      tmp.position.set(cx - slabCols / 2 + 0.5, -6 - ((cx * 7 + cz * 3) % 5 === 0 ? 0.15 : 0), cz - slabRows / 2 + 0.5);
      tmp.updateMatrix();
      slab.setMatrixAt(i, tmp.matrix);
      slab.setColorAt(i, new THREE.Color((cx + cz) % 2 ? '#3a3b35' : '#2e302b'));
    }
    dog.add(slab);

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(13, 3.2),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4 }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -5.46;
    body.add(shadow);

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let halfW = 1;
    let halfH = 1;

    let sharp = false;
    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setPixelRatio(sharp ? Math.min(window.devicePixelRatio, 2) : 1 / PIXEL);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
      halfW = halfH * camera.aspect;
    };

    /** World position and scale that fit the model inside an element's box. */
    const fit = (el: Element | null) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      const w = window.innerWidth;
      const h = window.innerHeight;
      return {
        x: ((r.left + r.width / 2) / w) * 2 * halfW - halfW,
        y: halfH - ((r.top + r.height / 2) / h) * 2 * halfH,
        s: Math.min(((r.height / h) * 2 * halfH) / MODEL_H, ((r.width / w) * 2 * halfW) / MODEL_W),
        bottom: r.bottom,
      };
    };

    const onPointer = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };

    resize();
    window.addEventListener('resize', resize);
    if (!reduced) window.addEventListener('pointermove', onPointer, { passive: true });

    let raf = 0;
    let last = performance.now();
    let lastScroll = window.scrollY;
    let speed = 0; // smoothed scroll speed, px per frame
    let moving = 0;
    let walk = 0;
    let facing = 1; // 1 = walking down the page (to the right), -1 = back up
    let turn = -0.45;
    let guide = -1; // set on the first frame

    // Byte pops onto his platform when the intro hands over.
    let appearAt = document.documentElement.dataset.intro === 'done' ? 0 : Infinity;

    const frame = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;

      pointer.x += (pointer.tx - pointer.x) * 0.06;
      pointer.y += (pointer.ty - pointer.y) * 0.06;

      const sy = window.scrollY;
      const delta = sy - lastScroll;
      lastScroll = sy;
      speed += (delta - speed) * 0.2;
      moving += ((reduced ? 0 : clamp01(Math.abs(speed) / 6)) - moving) * 0.15;
      if (Math.abs(speed) > 0.6) facing = speed > 0 ? 1 : -1;
      walk += dt * (5 + 9 * moving);

      const stage = fit(document.getElementById('byte-stage'));
      const corner = fit(document.getElementById('byte-guide'));
      const h = window.innerHeight;

      // 0 while the hero platform is in view, 1 once it has scrolled away.
      const target = stage ? smooth((h * 0.55 - stage.bottom) / (h * 0.4)) : 1;
      guide = reduced || guide < 0 ? target : guide + (target - guide) * 0.12;
      // Chunky pixels suit him big in the hero; small in the corner he needs every pixel.
      if (guide > 0.6 !== sharp) {
        sharp = guide > 0.6;
        resize();
      }

      const a = stage ?? corner;
      const b = corner ?? stage;
      if (!a || !b) {
        canvas.style.opacity = '0';
        if (!reduced) raf = requestAnimationFrame(frame);
        return;
      }
      canvas.style.opacity = '1';

      const appear = appearAt === Infinity ? 0 : reduced ? 1 : clamp01((now - appearAt) / 650);
      const pop = appear >= 1 ? 1 : easeOutBack(appear);
      // A hop on the way between the platform and the corner.
      const hop = Math.sin(guide * Math.PI) * 5;
      const scale = a.s + (b.s - a.s) * guide;

      dog.position.set(a.x + (b.x - a.x) * guide, a.y + (b.y - a.y) * guide + hop * scale, 0);
      dog.scale.setScalar(Math.max(0.0001, scale * pop));

      // In the hero he looks at the pointer; as the guide he faces the way you scroll.
      const heroTurn = -0.45 + pointer.x * 0.5;
      const guideTurn = facing > 0 ? -0.35 : Math.PI + 0.35;
      const want = heroTurn + (guideTurn - heroTurn) * guide;
      turn += (want - turn) * (reduced ? 1 : 0.1);
      body.rotation.set(0.1 + pointer.y * 0.12 * (1 - guide), turn, 0);
      body.position.y = Math.abs(Math.sin(walk)) * 0.35 * moving;

      slabMat.opacity = 1 - smooth(guide * 2.5);
      slab.visible = slabMat.opacity > 0.01;
      slab.position.y = -guide * 4;

      const wag = (1 - moving) * (0.7 + 0.3 * Math.sin(t * 0.7));
      for (let i = 0; i < voxels.length; i++) {
        const v = voxels[i];
        tmp.position.copy(v.base);
        if (!reduced) {
          if (v.leg >= 0) {
            const p = walk * 2 + LEG_PHASE[v.leg];
            tmp.position.x += Math.sin(p) * 0.45 * moving;
            tmp.position.y += Math.max(0, Math.cos(p)) * 0.5 * moving;
          }
          if (v.tail) tmp.position.z += Math.sin(t * 12) * 0.3 * v.tail * wag;
          if (v.head) tmp.position.y += Math.sin(walk * 2 + 0.6) * 0.12 * moving;
        }
        tmp.updateMatrix();
        mesh.setMatrixAt(i, tmp.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
      if (!reduced) raf = requestAnimationFrame(frame);
    };

    const onIntro = () => {
      appearAt = performance.now();
      if (reduced) frame();
    };
    window.addEventListener('lm:intro-done', onIntro);

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (document.visibilityState === 'visible' && !reduced) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    if (reduced) {
      // No animation: draw Byte still, and again only when he has to move.
      frame();
      window.addEventListener('resize', frame);
      window.addEventListener('scroll', frame, { passive: true });
    } else {
      raf = requestAnimationFrame(frame);
    }

    ready('ready');

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('resize', frame);
      window.removeEventListener('scroll', frame);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('lm:intro-done', onIntro);
      document.removeEventListener('visibilitychange', onVisibility);
      geometry.dispose();
      material.dispose();
      slabMat.dispose();
      renderer.dispose();
    };
  }, [reduced]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[25] h-screen w-screen"
      style={{ imageRendering: 'pixelated', opacity: 0 }}
    />
  );
}
