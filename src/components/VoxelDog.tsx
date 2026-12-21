import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { DOG_FRAMES } from './Pixel';

// Byte, the site's dachshund, as a 3D voxel model that assembles itself while the page scrolls.
// At the top of the page its blocks float around the hero; by the contact section every block
// has landed and the dog wags its tail. Rendered at half resolution so it stays pixel art.

const COLORS: Record<string, string> = { o: '#e5804f', d: '#9a4f2c', k: '#141412', w: '#f3d9b8' };
const PIXEL = 2; // CSS pixels per rendered pixel

type Voxel = {
  target: THREE.Vector3;
  start: THREE.Vector3;
  spin: THREE.Euler;
  order: number;
  phase: number;
  tail: number; // 0 for body blocks, >0 for tail blocks (further from the body = larger)
};

function buildVoxels(): { voxels: Voxel[]; colors: THREE.Color[] } {
  const rows = DOG_FRAMES[0];
  const height = rows.length;
  const width = Math.max(...rows.map((r) => r.length));
  const voxels: Voxel[] = [];
  const colors: THREE.Color[] = [];
  const rand = mulberry32(7);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const key = rows[y][x];
      if (!COLORS[key]) continue;
      const isLeg = y >= height - 2;
      const isTail = x <= 2 && y >= 4 && y <= 6;
      // Legs stand in two pairs (front and back of the body), the tail is one block thick.
      const depths = isLeg ? [-1, 1] : isTail ? [0] : [-1, 0, 1];
      for (const z of depths) {
        // Eyes only show on the outside faces.
        const c = key === 'k' && !isLeg && z === 0 ? 'o' : key;
        const angle = rand() * Math.PI * 2;
        const radius = 9 + rand() * 14;
        voxels.push({
          target: new THREE.Vector3(x - width / 2 + 0.5, height / 2 - y - 0.5, z),
          // Scattered wide across the screen, more horizontally than vertically.
          start: new THREE.Vector3(Math.cos(angle) * radius * 1.4, (rand() - 0.5) * 18, Math.sin(angle) * radius * 0.6 - 4),
          spin: new THREE.Euler(rand() * 6, rand() * 6, rand() * 6),
          // Built from the paws up, with a little jitter so rows don't land all at once.
          order: Math.min(1, ((height - 1 - y) / (height - 1)) * 0.82 + rand() * 0.18),
          phase: rand() * Math.PI * 2,
          tail: isTail ? 3 - x : 0,
        });
        colors.push(new THREE.Color(COLORS[c]));
      }
    }
  }
  return { voxels, colors };
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeOutBack = (t: number) => {
  const c = 1.4;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};

export default function VoxelDog({ reduced }: { reduced: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'low-power' });
    } catch {
      return; // No WebGL: the page works the same without Byte.
    }
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
    camera.position.set(0, 0, 42);

    scene.add(new THREE.HemisphereLight(0xfff1e0, 0x1a1b18, 1.4));
    const key = new THREE.DirectionalLight(0xffe6cc, 2.2);
    key.position.set(-8, 14, 12);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x4ade80, 2.6);
    rim.position.set(10, 4, -14);
    scene.add(rim);

    const { voxels, colors } = buildVoxels();
    const geometry = new THREE.BoxGeometry(0.94, 0.94, 0.94);
    const material = new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0.05, flatShading: true });
    const mesh = new THREE.InstancedMesh(geometry, material, voxels.length);
    colors.forEach((c, i) => mesh.setColorAt(i, c));
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    const dog = new THREE.Group();
    dog.add(mesh);
    scene.add(dog);

    // Shadow blocks under the paws, lit as the dog lands.
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 3.4),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -5.6;
    dog.add(floor);

    const tmp = new THREE.Object3D();
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let progress = reduced ? 1 : 0;
    let layout = { x: 0, y: 0, scale: 1, base: 0.5 };
    let halfW = 1;
    let halfH = 1;
    let dock: HTMLElement | null = null;

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setPixelRatio(1 / PIXEL);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      // Visible half-width at the dog's depth, to park it in the right-hand third on wide screens.
      halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
      halfW = halfH * camera.aspect;
      layout =
        w >= 1024
          ? { x: halfW * 0.5, y: -halfH * 0.1, scale: 0.82, base: 0.55 }
          : { x: 0, y: -halfH * 0.42, scale: 0.75, base: 0.3 };
    };

    const onScroll = () => {
      if (reduced) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress = max > 0 ? clamp01(window.scrollY / max) : 0;
    };

    const onPointer = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };

    resize();
    onScroll();
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', onScroll, { passive: true });
    if (!reduced) window.addEventListener('pointermove', onPointer, { passive: true });

    let raf = 0;
    let shown = progress;
    const clock = new THREE.Clock();

    const frame = () => {
      const t = clock.getElapsedTime();
      // Ease towards the scroll position so fast flicks still look like building, not teleporting.
      shown += (progress - shown) * 0.08;
      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;

      // Once the contact section's dock scrolls into view, Byte flies into it and finishes building.
      const dockEl = dock ?? (dock = document.getElementById('byte-dock'));
      let end = 0;
      let dockX = layout.x;
      let dockY = layout.y;
      let dockScale = layout.scale;
      if (dockEl) {
        const r = dockEl.getBoundingClientRect();
        const h = window.innerHeight;
        const cy = r.top + r.height * 0.45;
        end = smooth(h * 1.05, h * 0.72, cy);
        dockX = ((r.left + r.width / 2) / window.innerWidth) * 2 * halfW - halfW;
        dockY = halfH - (cy / h) * 2 * halfH;
        // Fit the model (about 16 x 13 units with its shadow) inside the dock.
        dockScale = Math.min(((r.height / h) * 2 * halfH) / 13, ((r.width / window.innerWidth) * 2 * halfW) / 19);
      }

      const build = Math.max(smooth(0.04, 0.85, shown), end); // how much of the dog is assembled
      const done = smooth(0.92, 1, build);

      for (let i = 0; i < voxels.length; i++) {
        const v = voxels[i];
        const local = clamp01((build - v.order * 0.78) / 0.22);
        const e = local >= 1 ? 1 : easeOutBack(local);
        const float = 1 - local;
        tmp.position.set(
          v.start.x + (v.target.x - v.start.x) * e + Math.sin(t * 0.6 + v.phase) * 0.8 * float,
          v.start.y + (v.target.y - v.start.y) * e + Math.cos(t * 0.5 + v.phase) * 0.8 * float,
          v.start.z + (v.target.z - v.start.z) * e,
        );
        if (v.tail) tmp.position.z += Math.sin(t * 11) * 0.28 * v.tail * done;
        tmp.rotation.set(v.spin.x * float + t * 0.3 * float, v.spin.y * float + t * 0.2 * float, v.spin.z * float);
        const s = 0.35 + 0.65 * e;
        tmp.scale.setScalar(s);
        tmp.updateMatrix();
        mesh.setMatrixAt(i, tmp.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;

      // Turntable while building, settling into a three-quarter view once complete.
      // Ends nearly side-on in the dock, so the dachshund shows off its length.
      const turn = (-0.55 + (1 - build) * 2.4) * (1 - end) + -0.32 * end;
      dog.rotation.set(0.12 + pointer.y * 0.12, turn + pointer.x * 0.35, 0);
      dog.position.set(
        layout.x + (dockX - layout.x) * end,
        layout.y + (dockY - layout.y) * end + Math.sin(t * 2.2) * 0.18 * done,
        0,
      );
      dog.scale.setScalar(layout.scale + (dockScale - layout.scale) * end);
      (floor.material as THREE.MeshBasicMaterial).opacity = 0.35 * done;

      canvas.style.opacity = String(layout.base + (1 - layout.base) * Math.max(end, 1 - smooth(0, 0.06, shown)));

      renderer.render(scene, camera);
      if (!reduced) raf = requestAnimationFrame(frame);
    };

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (document.visibilityState === 'visible' && !reduced) {
        clock.getDelta();
        raf = requestAnimationFrame(frame);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    if (reduced) {
      // No animation: draw the finished dog once, and again only when it needs to move.
      frame();
      window.addEventListener('resize', frame);
      window.addEventListener('scroll', frame, { passive: true });
    } else {
      raf = requestAnimationFrame(frame);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('resize', frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('scroll', frame);
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVisibility);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [reduced]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-0 h-screen w-screen"
      style={{ imageRendering: 'pixelated', opacity: 0 }}
    />
  );
}
