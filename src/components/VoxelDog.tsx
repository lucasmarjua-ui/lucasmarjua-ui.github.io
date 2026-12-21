import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { DOG_FRAMES, DOG_PALETTE } from './Pixel';

// Byte, the site's Jack Russell terrier, as a 3D voxel model that keeps the visitor company. No words.
//  - Hero: he stands on a block platform (#byte-stage) and looks at the pointer.
//  - Scrolling: he hops down and runs along the bottom of the screen, as far as you scroll;
//    at an edge he turns round, and scrolling back up sends him the other way.
//  - Section titles: when one comes into view he jumps up beside it (a [data-byte-spot] box),
//    rides along with it, then jumps back down when it leaves.
//  - Stop scrolling and he stops, turns to look at you and wags his tail.
// The platform is drawn at half resolution (chunky pixel art); the small running dog is sharp.

const COLORS = DOG_PALETTE;
const MODEL_W = 17; // world units across the model, used to size it in CSS pixels
const MODEL_H = 14;
const LEG_PHASE = [0, Math.PI, Math.PI, 0]; // trot: diagonal legs move together

type Voxel = { base: THREE.Vector3; leg: number; tail: number; head: boolean };
type Mode = 'hero' | 'spot' | 'ground';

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
      const isTail = x <= 2 && y <= 6; // upright tail
      const depths = isLeg ? [-1, 1] : isTail ? [0] : [-1, 0, 1];
      for (const z of depths) {
        const c = key === 'k' && !isLeg && z === 0 ? 'w' : key; // eyes only on the outside faces
        voxels.push({
          base: new THREE.Vector3(x - width / 2 + 0.5, height / 2 - y - 0.5, z),
          leg: isLeg ? (x < width / 2 ? 0 : 2) + (z < 0 ? 0 : 1) : -1,
          tail: isTail ? (7 - y) / 3 : 0, // the tip swings the most
          head: x >= 10 && y <= 5,
        });
        colors.push(new THREE.Color(COLORS[c]));
      }
    }
  }
  return { voxels, colors };
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const easeOutBack = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
const triangle = (u: number) => {
  const f = ((u % 2) + 2) % 2;
  return f < 1 ? f : 2 - f;
};
/** Shortest way round between two angles. */
const turnTowards = (from: number, to: number, k: number) => {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return from + d * k;
};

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
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
    camera.position.set(0, 0, 80);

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

    const dog = new THREE.Group(); // position and size
    const body = new THREE.Group(); // turning, bobbing, tilting
    body.add(mesh);
    dog.add(body);
    scene.add(dog);

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(13, 3.2),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4 }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -5.96;
    dog.add(shadow); // stays on the ground when Byte jumps (moved below)

    // The hero platform stays in the hero when Byte jumps off it.
    const slabCols = 16;
    const slabRows = 6;
    const slabMat = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true, transparent: true });
    const slab = new THREE.InstancedMesh(geometry, slabMat, slabCols * slabRows);
    const tmp = new THREE.Object3D();
    for (let i = 0; i < slabCols * slabRows; i++) {
      const cx = i % slabCols;
      const cz = Math.floor(i / slabCols);
      tmp.position.set(cx - slabCols / 2 + 0.5, -6.5 - ((cx * 7 + cz * 3) % 5 === 0 ? 0.15 : 0), cz - slabRows / 2 + 0.5);
      tmp.updateMatrix();
      slab.setMatrixAt(i, tmp.matrix);
      slab.setColorAt(i, new THREE.Color((cx + cz) % 2 ? '#3a3b35' : '#2e302b'));
    }
    const platform = new THREE.Group();
    platform.add(slab);
    scene.add(platform);

    let w = window.innerWidth;
    let h = window.innerHeight;
    let perPx = 1; // world units per CSS pixel at z = 0
    let sharp = false;

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      renderer.setPixelRatio(sharp ? Math.min(window.devicePixelRatio, 2) : 0.5);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      perPx = (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z) / h;
    };
    const toWorld = (px: number, py: number, out: THREE.Vector3) => out.set((px - w / 2) * perPx, (h / 2 - py) * perPx, 0);

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointer = (e: PointerEvent) => {
      pointer.tx = (e.clientX / w) * 2 - 1;
      pointer.ty = (e.clientY / h) * 2 - 1;
    };

    resize();
    window.addEventListener('resize', resize);
    if (!reduced) window.addEventListener('pointermove', onPointer, { passive: true });

    // --- Behaviour state (CSS pixel space; x, y are the centre of the dog) ---
    const pos = { x: -200, y: -200, size: 150 };
    let mode: Mode | null = null;
    let spotEl: Element | null = null;
    let jump: { x: number; y: number; size: number; t0: number; dur: number; height: number } | null = null;
    let lastScroll = window.scrollY;
    let lastScrollAt = 0;
    let prevX = pos.x;
    let speed = 0; // smoothed horizontal speed, px per frame
    let walk = 0;
    let facing = 1;
    let turn = -0.45;
    let last = performance.now();
    let appearAt = document.documentElement.dataset.intro === 'done' ? 0 : Infinity;
    let platformAlpha = 1;
    const v = new THREE.Vector3();

    const runSize = () => (w >= 640 ? 150 : 104);

    /** Where Byte wants to be right now, and how big. */
    const pickTarget = () => {
      const stage = document.getElementById('byte-stage')?.getBoundingClientRect();
      if (stage && stage.width && stage.bottom > h * 0.55) {
        const size = Math.min(stage.width, (stage.height * MODEL_W) / MODEL_H);
        return { mode: 'hero' as Mode, x: stage.left + stage.width / 2, y: stage.top + stage.height / 2, size, el: null };
      }
      const size = runSize();
      const dogH = (size * MODEL_H) / MODEL_W;
      if (!reduced) {
        for (const el of document.querySelectorAll<HTMLElement>('[data-byte-spot]')) {
          // Title spots on wide screens only; the archive floor spot everywhere.
          const floor = el.dataset.byteSpot === 'floor';
          if (!floor && w < 640) continue;
          const r = el.getBoundingClientRect();
          if (r.width && r.top > 70 && r.bottom < (floor ? h - 20 : h * 0.62)) {
            // Paws on the title's baseline.
            return { mode: 'spot' as Mode, x: r.left + size / 2, y: r.bottom - dogH / 2 + dogH * 0.08, size, el };
          }
        }
      }
      const margin = size * 0.6;
      const span = Math.max(1, w - margin * 2);
      // Runs one screen-width for every ~1.2 screen-widths you scroll, turning at the edges.
      const x = reduced ? w - margin : margin + triangle(window.scrollY / (span * 1.2)) * span;
      return { mode: 'ground' as Mode, x, y: h - dogH / 2 + dogH * 0.04, size, el: null };
    };

    const frame = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;

      pointer.x += (pointer.tx - pointer.x) * 0.06;
      pointer.y += (pointer.ty - pointer.y) * 0.06;
      if (window.scrollY !== lastScroll) {
        lastScroll = window.scrollY;
        lastScrollAt = now;
      }
      const idle = now - lastScrollAt > 1400;

      const target = pickTarget();
      if (mode === null) {
        pos.x = target.x;
        pos.y = target.y;
        pos.size = target.size;
        prevX = pos.x;
      } else if (target.mode !== mode || target.el !== spotEl) {
        // Jump to the new place: platform, title or ground.
        if (reduced) jump = null;
        else {
          const dist = Math.hypot(target.x - pos.x, target.y - pos.y);
          jump = {
            x: pos.x,
            y: pos.y,
            size: pos.size,
            t0: now,
            dur: Math.min(750, 380 + dist * 0.4),
            height: Math.min(160, 50 + dist * 0.25),
          };
        }
      }
      mode = target.mode;
      spotEl = target.el;

      let lift = 0; // height off the ground in the middle of a jump
      if (jump) {
        const p = clamp01((now - jump.t0) / jump.dur);
        const e = easeInOut(p);
        pos.x = jump.x + (target.x - jump.x) * e;
        pos.y = jump.y + (target.y - jump.y) * e;
        pos.size = jump.size + (target.size - jump.size) * e;
        lift = Math.sin(p * Math.PI) * jump.height;
        if (p >= 1) jump = null;
      } else if (reduced) {
        pos.x = target.x;
        pos.y = target.y;
        pos.size = target.size;
      } else {
        const k = mode === 'ground' ? 0.2 : 0.5;
        pos.x += (target.x - pos.x) * k;
        pos.y += (target.y - pos.y) * 0.5;
        pos.size += (target.size - pos.size) * 0.3;
      }

      // Running speed comes from how far he actually moved sideways.
      const dx = pos.x - prevX;
      prevX = pos.x;
      speed += (Math.abs(dx) - speed) * 0.25;
      const running = reduced || jump ? 0 : clamp01(speed / 4);
      if (Math.abs(dx) > 0.35) facing = dx > 0 ? 1 : -1;
      walk += dt * (4 + 14 * running);

      // Sharp rendering once he is small; chunky pixels on the platform.
      if ((mode !== 'hero') !== sharp) {
        sharp = mode !== 'hero';
        resize();
      }

      const appear = appearAt === Infinity ? 0 : reduced ? 1 : clamp01((now - appearAt) / 650);
      const pop = appear >= 1 ? 1 : easeOutBack(appear);
      if (appear <= 0) {
        canvas.style.opacity = '0';
        if (!reduced) raf = requestAnimationFrame(frame);
        return;
      }
      canvas.style.opacity = '1';

      const scale = (pos.size * perPx) / MODEL_W;
      toWorld(pos.x, pos.y - lift, v);
      dog.position.copy(v);
      dog.scale.setScalar(Math.max(0.0001, scale * pop));
      shadow.position.y = -5.96 - lift * perPx / Math.max(scale, 0.0001);
      (shadow.material as THREE.MeshBasicMaterial).opacity = 0.4 * (1 - clamp01(lift / 120));

      // Which way he looks.
      let want: number;
      if (mode === 'hero' && !jump) want = -0.45 + pointer.x * 0.5;
      else if (mode === 'spot' && !jump)
        want = (spotEl as HTMLElement | null)?.dataset.byteFace === 'right' ? -0.55 : Math.PI + 0.55; // towards the title or the tapes
      else if (idle && !jump) want = -1.15; // stopped: turns to look at you
      else want = facing > 0 ? -0.22 : Math.PI + 0.22;
      turn = reduced ? want : turnTowards(turn, want, 0.12);
      const pitch = jump ? Math.cos(clamp01((now - jump.t0) / jump.dur) * Math.PI) * 0.25 * facing : 0;
      body.rotation.set(mode === 'hero' ? 0.1 + pointer.y * 0.12 : 0.05, turn, pitch);
      body.position.y = Math.abs(Math.sin(walk)) * 0.45 * running;

      // Platform: fixed to the hero stage.
      const stage = document.getElementById('byte-stage')?.getBoundingClientRect();
      // The platform belongs to Byte: it fades out when he jumps off and back when he returns.
      const wantPlatform = mode === 'hero' ? 1 : 0;
      platformAlpha = reduced ? wantPlatform : platformAlpha + (wantPlatform - platformAlpha) * 0.12;
      slabMat.opacity = platformAlpha * pop;
      platform.visible = Boolean(stage && stage.bottom > 0 && stage.top < h) && slabMat.opacity > 0.01;
      if (stage && platform.visible) {
        const size = Math.min(stage.width, (stage.height * MODEL_W) / MODEL_H);
        toWorld(stage.left + stage.width / 2, stage.top + stage.height / 2, v);
        platform.position.copy(v);
        platform.scale.setScalar((size * perPx) / MODEL_W);
        platform.rotation.set(0.1 + pointer.y * 0.12, -0.45 + pointer.x * 0.5, 0);
      }

      const wag = jump ? 0.3 : 1 - running * 0.6;
      const wagSpeed = idle ? 14 : 10;
      for (let i = 0; i < voxels.length; i++) {
        const vx = voxels[i];
        tmp.position.copy(vx.base);
        if (!reduced) {
          if (vx.leg >= 0) {
            if (jump) {
              // Legs stretched out front and back mid-air.
              tmp.position.x += (vx.leg < 2 ? -0.4 : 0.4) * Math.sin(clamp01((now - jump.t0) / jump.dur) * Math.PI);
            } else {
              const p = walk * 2 + LEG_PHASE[vx.leg];
              tmp.position.x += Math.sin(p) * 0.5 * running;
              tmp.position.y += Math.max(0, Math.cos(p)) * 0.55 * running;
            }
          }
          if (vx.tail) tmp.position.z += Math.sin(t * wagSpeed) * 0.3 * vx.tail * wag;
          if (vx.head) tmp.position.y += Math.sin(walk * 2 + 0.6) * 0.14 * running;
        }
        tmp.updateMatrix();
        mesh.setMatrixAt(i, tmp.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
      if (!reduced) raf = requestAnimationFrame(frame);
    };

    let raf = 0;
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
