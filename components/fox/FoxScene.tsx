"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * The fox: a procedural low-poly fox, ported from the owner's artifact (Three.js r128) to the
 * current `three` package. It revolves on its own, can be dragged to spin with inertia, and
 * reacts to a tap with a hop. Rendering pauses while hidden or off-screen, and everything is
 * disposed on unmount so navigating back and forth never leaks GPU memory.
 */

export interface FoxProps {
  /** Radians per second of the automatic spin. */
  spin?: number;
  /** Drag to spin and tap to react. */
  interactive?: boolean;
  /** Drifting glow particles around the fox (off for small rings). */
  ambient?: boolean;
  /** Called after a tap on the fox. */
  onTap?: () => void;
  className?: string;
  label?: string;
}

const GLOW = 0x89cff0;

export default function FoxScene({ spin = 0.32, interactive = true, ambient = true, onTap, className, label = "The fox" }: FoxProps) {
  const host = useRef<HTMLDivElement>(null);
  const tapRef = useRef(onTap);
  useEffect(() => {
    tapRef.current = onTap;
  }, [onTap]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const k = reduce ? 0.35 : 1;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      el.dataset.failed = "true"; // no WebGL: the CSS fallback below shows instead
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.setClearColor(0x000000, 0);
    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.style.touchAction = interactive ? "none" : "auto";
    if (interactive) canvas.style.cursor = "grab";
    el.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
    const disposables: { dispose(): void }[] = [];
    const track = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

    /* ---------- helpers ---------- */
    function radialTexture(stops: [number, string][]) {
      const c = document.createElement("canvas");
      c.width = c.height = 256;
      const g = c.getContext("2d")!;
      const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      stops.forEach(([o, col]) => grd.addColorStop(o, col));
      g.fillStyle = grd;
      g.fillRect(0, 0, 256, 256);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return track(t);
    }
    const mat = (color: number, emissiveIntensity: number) =>
      track(new THREE.MeshStandardMaterial({ color, emissive: GLOW, emissiveIntensity, roughness: 0.72, metalness: 0.05, flatShading: true }));
    const mBody = mat(0x3d8fc4, 0.14);
    const mPale = mat(0xb9e2f8, 0.2);
    const mDark = mat(0x14323f, 0.05);
    const glowMats = [mBody, mPale, mDark];
    const baseEmissive = [0.14, 0.2, 0.05];
    function mesh(geo: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0, sx?: number, sy?: number, sz?: number) {
      track(geo);
      const m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      if (sx !== undefined) m.scale.set(sx, sy!, sz!);
      return m;
    }

    /* ---------- the fox, sitting, facing +z ---------- */
    const pivot = new THREE.Group();
    const fox = new THREE.Group();
    fox.position.y = -1.3;
    pivot.add(fox);
    scene.add(pivot);

    const torso = new THREE.Group();
    fox.add(torso);
    const body = mesh(new THREE.CylinderGeometry(0.36, 0.64, 1.45, 7), mBody, 0, 0.8, -0.12);
    body.rotation.x = 0.22;
    torso.add(body);
    torso.add(mesh(new THREE.IcosahedronGeometry(0.5, 0), mBody, 0.5, 0.42, -0.2, 0.75, 0.85, 1.15));
    torso.add(mesh(new THREE.IcosahedronGeometry(0.5, 0), mBody, -0.5, 0.42, -0.2, 0.75, 0.85, 1.15));
    torso.add(mesh(new THREE.IcosahedronGeometry(0.42, 0), mPale, 0, 1.08, 0.3, 0.8, 1.2, 0.55));

    for (const s of [-1, 1]) {
      const leg = mesh(new THREE.CylinderGeometry(0.115, 0.085, 1.0, 5), mDark, s * 0.2, 0.5, 0.44);
      leg.rotation.x = -0.06;
      fox.add(leg);
      fox.add(mesh(new THREE.IcosahedronGeometry(0.13, 0), mDark, s * 0.2, 0.07, 0.52, 1, 0.6, 1.5));
      fox.add(mesh(new THREE.IcosahedronGeometry(0.13, 0), mDark, s * 0.56, 0.07, 0.3, 1, 0.6, 1.7));
    }

    const head = new THREE.Group();
    head.position.set(0, 1.8, 0.22);
    fox.add(head);
    head.add(mesh(new THREE.IcosahedronGeometry(0.52, 0), mBody, 0, 0, 0, 1.15, 0.92, 1));
    const snout = mesh(new THREE.ConeGeometry(0.27, 0.78, 5), mPale, 0, -0.12, 0.6, 1, 1, 0.78);
    snout.rotation.x = Math.PI / 2;
    head.add(snout);
    head.add(mesh(new THREE.IcosahedronGeometry(0.075, 0), mDark, 0, -0.1, 0.99));
    const eyeMat = track(new THREE.MeshBasicMaterial({ color: 0xf2fbff }));
    const eyes: THREE.Mesh[] = [];
    const ears: (THREE.Group & { side: number })[] = [];
    for (const s of [-1, 1]) {
      const cheek = mesh(new THREE.ConeGeometry(0.25, 0.52, 4), mPale, s * 0.47, -0.16, 0.1);
      cheek.rotation.z = -s * (Math.PI / 2 + 0.45);
      head.add(cheek);
      const eye = mesh(new THREE.SphereGeometry(0.062, 10, 8), eyeMat, s * 0.25, 0.07, 0.43, 1.35, 0.8, 0.6);
      eye.rotation.z = s * 0.32;
      head.add(eye);
      eyes.push(eye);
      const ear = Object.assign(new THREE.Group(), { side: s });
      ear.position.set(s * 0.31, 0.36, -0.06);
      ear.rotation.z = -s * 0.2;
      ear.add(mesh(new THREE.ConeGeometry(0.21, 0.66, 4), mBody, 0, 0.3, 0));
      ear.add(mesh(new THREE.ConeGeometry(0.12, 0.42, 4), mPale, 0, 0.25, 0.07));
      head.add(ear);
      ears.push(ear);
    }

    const tail = new THREE.Group();
    fox.add(tail);
    const tr = [0.24, 0.32, 0.38, 0.41, 0.37, 0.29, 0.19];
    tr.forEach((r, i) => {
      const t = i / (tr.length - 1);
      const th = Math.PI * (0.08 + 0.74 * t);
      const R = 0.86 + 0.2 * t;
      const seg = mesh(new THREE.IcosahedronGeometry(r, 0), i >= 5 ? mPale : mBody, Math.sin(th) * R, r * 0.82, -Math.cos(th) * R, 1, 0.86, 1);
      seg.rotation.set(i * 0.7, i * 1.1, 0);
      tail.add(seg);
    });

    /* ---------- glow, ground, lights ---------- */
    const haloTex = radialTexture([
      [0, "rgba(137,207,240,.55)"],
      [0.35, "rgba(137,207,240,.16)"],
      [1, "rgba(137,207,240,0)"],
    ]);
    const halo = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: haloTex, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 })));
    halo.scale.set(7.5, 7.5, 1);
    halo.position.set(0, 0.15, -2.2);
    scene.add(halo);

    const pool = mesh(new THREE.CircleGeometry(2.7, 48), track(new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 })));
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = -1.31;
    scene.add(pool);

    const shadow = mesh(
      new THREE.CircleGeometry(1.25, 40),
      track(new THREE.MeshBasicMaterial({ map: radialTexture([[0, "rgba(2,10,8,.75)"], [0.6, "rgba(2,10,8,.35)"], [1, "rgba(2,10,8,0)"]]), transparent: true, depthWrite: false })),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -1.3;
    scene.add(shadow);

    function ring(inner: number, outer: number, opacity: number) {
      const r = mesh(new THREE.RingGeometry(inner, outer, 72), track(new THREE.MeshBasicMaterial({ color: GLOW, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })));
      r.rotation.x = -Math.PI / 2;
      r.position.y = -1.295;
      scene.add(r);
      return r;
    }
    ring(1.72, 1.735, 0.35);
    ring(2.3, 2.308, 0.16);
    const burst = ring(1.0, 1.035, 0);
    const burstMat = burst.material as THREE.MeshBasicMaterial;

    // Lights: intensities scaled by PI for the physically based lighting of current three.js.
    scene.add(new THREE.HemisphereLight(0xbfe6ff, 0x0b2a1c, 0.42 * Math.PI));
    const key = new THREE.DirectionalLight(0xdff2ff, 0.62 * Math.PI);
    key.position.set(3, 5, 4.5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(GLOW, 1.5 * Math.PI);
    rim.position.set(-3.5, 2.5, -4);
    scene.add(rim);
    const under = new THREE.PointLight(GLOW, 0.7 * Math.PI, 9, 0);
    under.position.set(0, -0.9, 2.2);
    scene.add(under);

    /* ---------- particles ---------- */
    const dust: THREE.Points[] = [];
    if (ambient) {
      const dotTex = radialTexture([[0, "rgba(255,255,255,1)"], [0.3, "rgba(190,230,250,.7)"], [1, "rgba(137,207,240,0)"]]);
      const makeDust = (n: number, size: number, opacity: number, zMin: number, zMax: number) => {
        const pos = new Float32Array(n * 3);
        const seed: { s: number; p: number; w: number }[] = [];
        for (let i = 0; i < n; i++) {
          pos[i * 3] = (Math.random() - 0.5) * 16;
          pos[i * 3 + 1] = (Math.random() - 0.5) * 11;
          pos[i * 3 + 2] = zMin + Math.random() * (zMax - zMin);
          seed.push({ s: 0.08 + Math.random() * 0.22, p: Math.random() * 6.28, w: 0.2 + Math.random() * 0.5 });
        }
        const geo = track(new THREE.BufferGeometry());
        geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        const pts = new THREE.Points(geo, track(new THREE.PointsMaterial({ map: dotTex, color: GLOW, size, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true })));
        pts.userData.seed = seed;
        scene.add(pts);
        dust.push(pts);
      };
      makeDust(110, 0.07, 0.55, -9, -2.5);
      makeDust(50, 0.13, 0.8, -2, 4);
    }

    /* ---------- framing: fit the fox to the container ---------- */
    const EXTENT = 2.95;
    let W = 1;
    let H = 1;
    function layout() {
      W = Math.max(1, el!.clientWidth);
      H = Math.max(1, el!.clientHeight);
      renderer.setSize(W, H, false);
      const aspect = W / H;
      const visH = Math.max(EXTENT / 0.62, EXTENT / (0.85 * aspect));
      const dist = visH / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      camera.aspect = aspect;
      camera.position.set(0, dist * 0.085, dist);
      camera.lookAt(0, 0.05, 0);
      camera.updateProjectionMatrix();
    }
    const ro = new ResizeObserver(layout);
    ro.observe(el);
    layout();

    /* ---------- interaction ---------- */
    let rotY = -0.55;
    let velY = 0;
    let tiltX = 0;
    let tiltTarget = 0;
    let down: { x: number; y: number } | null = null;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let reactT = -1;
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    const react = () => {
      reactT = 0;
      tapRef.current?.();
    };
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY };
      lastX = e.clientX;
      lastY = e.clientY;
      dragging = false;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      if (!dragging && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) {
        dragging = true;
        canvas.style.cursor = "grabbing";
      }
      if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        velY = dx * 0.0085;
        rotY += velY;
        tiltTarget = Math.max(-0.35, Math.min(0.35, tiltTarget + dy * 0.004));
      }
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (!down) return;
      if (!dragging) {
        const rect = canvas.getBoundingClientRect();
        ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        if (ray.intersectObject(fox, true).length) react();
      }
      down = null;
      dragging = false;
      tiltTarget = 0;
      canvas.style.cursor = "grab";
    };
    const onCancel = () => {
      down = null;
      dragging = false;
      tiltTarget = 0;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        react();
      }
      if (e.key === "ArrowLeft") velY = -0.06;
      if (e.key === "ArrowRight") velY = 0.06;
    };
    if (interactive) {
      canvas.tabIndex = 0;
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", `${label}. Drag to spin it, tap it to make it hop.`);
      canvas.addEventListener("pointerdown", onDown);
      canvas.addEventListener("pointermove", onMove);
      canvas.addEventListener("pointerup", onUp);
      canvas.addEventListener("pointercancel", onCancel);
      canvas.addEventListener("keydown", onKey);
    } else {
      canvas.setAttribute("aria-hidden", "true");
    }

    /* ---------- animation ---------- */
    const timer = new THREE.Timer();
    let nextBlink = 2.5;
    let blinkT = -1;
    let nextTwitch = 4;
    let twitchT = -1;
    let twitchEar = 0;
    let raf = 0;
    let visible = true;
    let onScreen = true;

    function frame(ts: number) {
      raf = requestAnimationFrame(frame);
      timer.update(ts);
      const dt = Math.min(timer.getDelta(), 0.05);
      const t = timer.getElapsed();

      if (!dragging) {
        rotY += velY + spin * k * dt; // auto-revolve, plus any leftover drag momentum
        velY *= 0.94;
      }
      tiltX += (tiltTarget - tiltX) * 0.08;
      pivot.rotation.y = rotY + Math.sin(t * 0.45) * 0.07 * k;
      pivot.rotation.x = tiltX;

      const breath = Math.sin(t * 1.5);
      torso.scale.set(1 + breath * 0.012 * k, 1 + breath * 0.022 * k, 1 + breath * 0.03 * k);
      head.position.y = 1.8 + breath * 0.022 * k;
      head.rotation.z = Math.sin(t * 0.6) * 0.06 * k;
      head.rotation.y = Math.sin(t * 0.37 + 1) * 0.16 * k;
      head.rotation.x = Math.sin(t * 0.5) * 0.04 * k;
      tail.rotation.y = Math.sin(t * 1.1) * 0.07 * k;
      fox.position.y = -1.3;
      fox.scale.set(1, 1, 1);

      if (t > nextBlink) {
        blinkT = 0;
        nextBlink = t + 2.6 + Math.random() * 3.5;
      }
      let lid = 1;
      if (blinkT >= 0) {
        blinkT += dt;
        lid = Math.max(0.08, Math.abs(1 - blinkT / 0.09));
        if (blinkT > 0.18) {
          blinkT = -1;
          lid = 1;
        }
      }
      eyes.forEach((e) => (e.scale.y = 0.8 * lid));

      if (t > nextTwitch) {
        twitchT = 0;
        twitchEar = Math.random() < 0.5 ? 0 : 1;
        nextTwitch = t + 3 + Math.random() * 4;
      }
      ears.forEach((ear) => {
        ear.rotation.x = 0;
        ear.rotation.z = -ear.side * 0.2;
      });
      if (twitchT >= 0) {
        twitchT += dt;
        ears[twitchEar].rotation.z += -ears[twitchEar].side * Math.sin((twitchT / 0.28) * Math.PI) * 0.28;
        if (twitchT > 0.28) twitchT = -1;
      }

      let pulse = 0;
      if (reactT >= 0) {
        reactT += dt / 0.95;
        const p = Math.min(reactT, 1);
        const arc = Math.sin(p * Math.PI);
        if (!reduce) {
          fox.position.y += arc * 0.42;
          const sq = Math.sin(p * Math.PI * 2) * 0.09 * (1 - p);
          fox.scale.set(1 - sq * 0.6, 1 + sq, 1 - sq * 0.6);
          head.rotation.z += Math.sin(p * Math.PI * 2) * 0.22;
          tail.rotation.y += Math.sin(p * Math.PI * 6) * 0.22 * (1 - p);
        }
        ears.forEach((ear) => {
          ear.rotation.z += ear.side * arc * 0.16;
          ear.rotation.x -= arc * 0.12;
        });
        pulse = Math.pow(1 - p, 1.6);
        burst.scale.setScalar(1 + p * 1.9);
        burstMat.opacity = 0.75 * (1 - p);
        if (reactT >= 1) {
          reactT = -1;
          burstMat.opacity = 0;
        }
      }

      const g = 1 + breath * 0.12 + pulse * 2.2;
      glowMats.forEach((m, i) => (m.emissiveIntensity = baseEmissive[i] * g));
      halo.material.opacity = 0.5 + breath * 0.05 + pulse * 0.35;
      halo.scale.setScalar(7.5 + pulse * 1.6);
      under.intensity = (0.7 + pulse * 1.6) * Math.PI;
      shadow.scale.setScalar(1 - (fox.position.y + 1.3) * 0.5);

      for (const pts of dust) {
        const a = pts.geometry.attributes.position as THREE.BufferAttribute;
        const s = pts.userData.seed as { s: number; p: number; w: number }[];
        for (let i = 0; i < s.length; i++) {
          let y = a.getY(i) + s[i].s * dt * k;
          if (y > 5.5) y = -5.5;
          a.setY(i, y);
          a.setX(i, a.getX(i) + Math.sin(t * s[i].w + s[i].p) * 0.0016 * k);
        }
        a.needsUpdate = true;
      }

      renderer.render(scene, camera);
    }

    // Only draw while the page is visible and the fox is on screen.
    const start = () => {
      if (!raf && visible && onScreen) {
        timer.reset();
        raf = requestAnimationFrame(frame);
      }
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVis = () => {
      visible = document.visibilityState === "visible";
      if (visible) start();
      else stop();
    };
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) start();
      else stop();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", onVis);
    start();

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      canvas.removeEventListener("keydown", onKey);
      disposables.forEach((d) => d.dispose());
      timer.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    };
  }, [spin, interactive, ambient, label]);

  return <div ref={host} className={`fox-host ${className ?? ""}`} />;
}
