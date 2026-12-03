"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GemErrorBoundary } from "@/components/three/gem-error-boundary";
import { PortalFallback } from "@/components/home/portal-fallback";

/**
 * THE ONYX PORTAL — JJ ONYX's signature hero centerpiece.
 *
 * A dimensional obsidian artifact floating in a dark universe:
 *   1. OUTER STRUCTURE  — a 12-facet machined obsidian housing ring with
 *                         champagne-gold rivets, bezel and hairline trim.
 *   2. CIRCULAR PORTAL  — the portrait, recessed inside the housing,
 *                         graded cinematically (desaturated lift, vignette)
 *                         behind a gold bezel and engraved bezel ticks.
 *   3. ORBITALS         — three independent metallic rings on different
 *                         depth planes with glowing gold markers.
 *   4. INNER ATMOSPHERE — shader-driven volumetric smoke (domain-warped
 *                         fbm, charcoal with gold illumination), golden
 *                         dust particles, a traveling light streak and a
 *                         breathing back-glow.
 *   5. MICRO DETAILS    — a slowly counter-rotating engraved inscription
 *                         ring ("JJ ONYX — OBSIDIAN DIVISION — …").
 *
 * Motion: a choreographed intro timeline (glow → smoke → portal → orbitals
 * → dust, per the brand spec), a very slow continuous rotation, breathing
 * lights, and a damped pointer parallax (camera + portal + atmosphere at
 * different depths). Everything is disposed on unmount.
 */

/* ────────────────────────── easing helpers ────────────────────────── */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ramp = (e: number, a: number, b: number) => clamp01((e - a) / (b - a));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t: number) => {
  const c = 1.70158;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};

/* ─────────────────────────── GLSL: smoke ──────────────────────────── */

const SMOKE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SMOKE_FRAG = /* glsl */ `
  #define OCTAVES __OCTAVES__
  uniform float uTime;
  uniform float uOpacity;
  uniform float uSeed;
  uniform vec2  uDrift;
  uniform vec3  uSmokeColor;
  uniform vec3  uGoldColor;
  uniform float uGoldAmt;
  uniform vec2  uGoldDir;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7)) + uSeed * 43.7) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  /* 2–3 octaves (tiered) — tuned for a cinematic look at a fraction of fbm5 cost */
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.55;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < OCTAVES; i++) {
      v += a * noise(p);
      p = rot * p * 2.08 + vec2(3.1, 7.7);
      a *= 0.52;
    }
    return v;
  }
  void main() {
    vec2 uv = vUv;
    vec2 p = uv * 3.1 + uSeed * 7.3;
    float t = uTime;
    /* single domain warp — the second warp was visual noise at 4x cost */
    vec2 q = vec2(
      fbm(p + t * 0.055 * uDrift),
      fbm(p.yx * 1.35 + vec2(2.7, 8.1) - t * 0.045 * uDrift)
    );
    float f = fbm(p + 1.9 * q);
    float d = distance(uv, vec2(0.5));
    float mask = smoothstep(0.52, 0.10, d);
    float smoke = smoothstep(0.28, 0.82, f) * mask;
    float g = smoothstep(0.95, 0.10, distance(uv, uGoldDir));
    vec3 col = mix(uSmokeColor, uGoldColor, clamp(uGoldAmt * g * smoke * 1.7, 0.0, 1.0));
    gl_FragColor = vec4(col, smoke * uOpacity);
    #include <colorspace_fragment>
  }
`;

/* ─────────────────────────── GLSL: dust ───────────────────────────── */

const DUST_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  attribute float aSeed;
  attribute float aSize;
  varying float vTwinkle;
  void main() {
    vec3 pos = position;
    float s = aSeed * 6.2831853;
    pos.y = mod(pos.y + uTime * (0.10 + aSeed * 0.16), 9.5) - 4.75;
    pos.x += sin(uTime * 0.28 + s) * 0.38;
    pos.z += cos(uTime * 0.21 + s * 1.7) * 0.30;
    vTwinkle = 0.5 + 0.5 * sin(uTime * (0.7 + aSeed * 1.7) + s * 5.0);
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = uSize * aSize * (14.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;

const DUST_FRAG = /* glsl */ `
  uniform float uOpacity;
  uniform vec3 uColor;
  varying float vTwinkle;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.04, d);
    gl_FragColor = vec4(uColor, a * vTwinkle * uOpacity);
    #include <colorspace_fragment>
  }
`;

/* ───────────────────── GLSL: portrait + inscription ───────────────── */

const PORTRAIT_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

  /* Cinematic grade (v6 clarity pass): the heavy desaturation + strong
     warm cast + shadow lift washed the portrait out. Now a whisper of
     grade — contrast and detail stay faithful to the original photo. */
const PORTRAIT_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uReveal;
  varying vec2 vUv;
  void main() {
    vec4 tex = texture2D(uMap, vUv);
    float lum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
    vec3 col = mix(tex.rgb, vec3(lum), 0.05);                 // whisper of editorial desaturation
    col = pow(col, vec3(1.02)) * vec3(1.06, 1.02, 0.985);     // gentle contrast + faint warmth
    col += vec3(0.03, 0.025, 0.018);                          // whisper of shadow lift
    gl_FragColor = vec4(col, uReveal);
    #include <colorspace_fragment>
  }
`;

const VIGNETTE_FRAG = /* glsl */ `
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float r = length(vUv - 0.5) * 2.0;
    float a = smoothstep(0.62, 1.02, r) * uOpacity;
    gl_FragColor = vec4(vec3(0.016, 0.02, 0.03), a);
    #include <colorspace_fragment>
  }
`;

const INSCRIPTION_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    vec2 c = vUv - 0.5;
    float ang = atan(c.y, c.x);
    float u = fract(ang / 6.2831853 + 0.5 + uOffset());
    vec4 tex = texture2D(uMap, vec2(u, 0.5));
    gl_FragColor = vec4(tex.rgb, tex.a * uOpacity);
    #include <colorspace_fragment>
  }
`;

/* uOffset() is injected per-instance so each ring can carry a rotation phase. */
const INSCRIPTION_FRAG_FN = `
  float uOffset() { return OFFSET; }
`;

/* ─────────────────────── canvas texture factories ─────────────────── */

function radialGlowTexture(inner: string, outer: string, size = 256): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function ringGlowTexture(size = 512): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, "rgba(212,168,87,0)");
  g.addColorStop(0.42, "rgba(212,168,87,0)");
  g.addColorStop(0.5, "rgba(233,203,134,0.85)");
  g.addColorStop(0.58, "rgba(212,168,87,0)");
  g.addColorStop(1.0, "rgba(212,168,87,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function streakTexture(size = 256): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0.0, "rgba(255,240,214,0)");
  g.addColorStop(0.42, "rgba(255,240,214,0.55)");
  g.addColorStop(0.5, "rgba(255,244,224,0.9)");
  g.addColorStop(0.58, "rgba(255,240,214,0.55)");
  g.addColorStop(1.0, "rgba(255,240,214,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Engraved bezel inscription — drawn to a wide strip, mapped with polar UVs. */
function inscriptionTexture(): THREE.Texture {
  const w = 2048;
  const h = 96;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, w, h);
  const text = "JJ ONYX  ✦  OBSIDIAN DIVISION  ✦  ADDIS ABABA  ✦  EST. MMXXV  ✦  ";
  ctx.font = "600 44px ui-monospace, Menlo, monospace";
  ctx.textBaseline = "middle";
  const charW = 27; // fixed advance — even, machined spacing
  const unit = Math.max(1, Math.ceil(w / (text.length * charW)) + 1);
  for (let r = 0; r < unit; r++) {
    const x0 = r * text.length * charW;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === " ") continue;
      const x = x0 + i * charW;
      ctx.fillStyle = "rgba(10,10,14,0.9)"; // engraved shadow
      ctx.fillText(ch, x + 1.5, h / 2 + 2);
      ctx.fillStyle = "rgba(212,168,87,0.92)"; // gold face
      ctx.fillText(ch, x, h / 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* ─────────────────────────── geometry helpers ─────────────────────── */

/** One chamfered annular wedge — a facet of the machined housing. */
function wedgeGeometry(a0: number, a1: number, rIn: number, rOut: number, depth: number) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, rOut, a0, a1, false);
  shape.absarc(0, 0, rIn, a1, a0, true);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.042,
    bevelSegments: 2,
    curveSegments: 5,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/** Cover-fit a photo texture across a circular disc (like object-fit: cover). */
function applyCoverUVs(geo: THREE.BufferGeometry, imageAspect: number) {
  const uv = geo.getAttribute("uv") as THREE.BufferAttribute;
  const su = imageAspect >= 1 ? imageAspect : 1;
  const sv = imageAspect >= 1 ? 1 : 1 / imageAspect;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    uv.setXY(i, 0.5 + (u - 0.5) * su, 0.5 + (v - 0.5) * sv);
  }
  uv.needsUpdate = true;
}

/* ──────────────────────────── the scene ───────────────────────────── */

interface PortalHandles {
  root: THREE.Group;
  update: (e: number, dt: number) => void;
  setPointer: (nx: number, ny: number) => void;
  dispose: () => void;
  portraitMaterial: THREE.ShaderMaterial;
  portraitGeometry: THREE.CircleGeometry;
}

function buildOnyxPortal(
  portraitTexture: THREE.Texture,
  dustCount: number,
  camera: THREE.Camera,
  smokeOctaves = 3
): PortalHandles {
  const root = new THREE.Group();

  /* palette */
  const GOLD = new THREE.Color("#d4a857");
  const GOLD_LIGHT = new THREE.Color("#e9cb86");

  /* ── materials ── */
  const obsidian = new THREE.MeshStandardMaterial({
    color: "#0c0d13",
    metalness: 0.9,
    roughness: 0.34,
    envMapIntensity: 1.15,
  });
  const obsidianDark = new THREE.MeshStandardMaterial({
    color: "#08090d",
    metalness: 0.85,
    roughness: 0.52,
    envMapIntensity: 0.8,
  });
  const gold = new THREE.MeshStandardMaterial({
    color: GOLD,
    metalness: 1.0,
    roughness: 0.24,
    envMapIntensity: 1.35,
  });
  const goldTrim = new THREE.MeshStandardMaterial({
    color: GOLD_LIGHT,
    metalness: 1.0,
    roughness: 0.17,
    envMapIntensity: 1.55,
  });
  const markerMat = new THREE.MeshStandardMaterial({
    color: "#ffd98a",
    emissive: "#ffb347",
    emissiveIntensity: 2.6,
  });

  /* ── 1. outer housing — 12 machined facets, merged into one mesh ── */
  const wedgeGeos: THREE.BufferGeometry[] = [];
  const facets = 12;
  for (let i = 0; i < facets; i++) {
    const a0 = (i / facets) * Math.PI * 2 + 0.032;
    const a1 = ((i + 1) / facets) * Math.PI * 2 - 0.032;
    wedgeGeos.push(wedgeGeometry(a0, a1, 2.72, 3.38, 0.62));
  }
  const housingGeo = mergeGeometries(wedgeGeos)!;
  wedgeGeos.forEach((g) => g.dispose());
  const housing = new THREE.Mesh(housingGeo, obsidian);

  /* gold rivets at the facet joints */
  const rivetGeos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < facets; i++) {
    const a = (i / facets) * Math.PI * 2;
    const g = new THREE.SphereGeometry(0.045, 12, 12);
    g.translate(Math.cos(a) * 3.06, Math.sin(a) * 3.06, 0.33);
    rivetGeos.push(g);
  }
  const rivetGeo = mergeGeometries(rivetGeos)!;
  rivetGeos.forEach((g) => g.dispose());
  const rivets = new THREE.Mesh(rivetGeo, goldTrim);

  /* engraved bezel ticks between the portrait and its gold lip */
  const tickGeos: THREE.BufferGeometry[] = [];
  const ticks = 72;
  for (let i = 0; i < ticks; i++) {
    const a = (i / ticks) * Math.PI * 2;
    const major = i % 6 === 0;
    const g = new THREE.BoxGeometry(major ? 0.02 : 0.011, major ? 0.1 : 0.055, 0.014);
    const x = Math.cos(a) * 2.53;
    const y = Math.sin(a) * 2.53;
    g.rotateZ(a - Math.PI / 2);
    g.translate(x, y, 0.33);
    tickGeos.push(g);
  }
  const tickGeo = mergeGeometries(tickGeos)!;
  tickGeos.forEach((g) => g.dispose());
  const tickRing = new THREE.Mesh(tickGeo, gold);

  /* bezel lip + outer hairline */
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(2.64, 0.05, 14, 140), gold);
  bezel.position.z = 0.34;
  const hairline = new THREE.Mesh(new THREE.TorusGeometry(3.52, 0.016, 8, 160), goldTrim);
  hairline.position.z = 0.12;

  /* recessed back plate — gives the portal physical depth */
  const backPlate = new THREE.Mesh(new THREE.CylinderGeometry(2.72, 2.72, 0.26, 64), obsidianDark);
  backPlate.rotation.x = Math.PI / 2;
  backPlate.position.z = -0.3;

  const housingGroup = new THREE.Group();
  housingGroup.add(housing, rivets, tickRing, bezel, hairline, backPlate);

  /* ── 2. circular portal — the portrait, recessed & graded ── */
  const portraitGeometry = new THREE.CircleGeometry(2.42, 72);
  const portraitMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: portraitTexture },
      uReveal: { value: 0 },
    },
    vertexShader: PORTRAIT_VERT,
    fragmentShader: PORTRAIT_FRAG,
    transparent: true,
  });
  const portrait = new THREE.Mesh(portraitGeometry, portraitMaterial);
  portrait.position.z = -0.55; // intro: slides forward into the housing
  portrait.renderOrder = 2;

  /* cinematic vignette pressed onto the portrait edge */
  const vignetteMaterial = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0 } },
    vertexShader: PORTRAIT_VERT,
    fragmentShader: VIGNETTE_FRAG,
    transparent: true,
    depthWrite: false,
  });
  const vignette = new THREE.Mesh(new THREE.CircleGeometry(2.43, 72), vignetteMaterial);
  vignette.position.z = -0.548;
  vignette.renderOrder = 3;

  /* traveling light streak — the "metallic reflection" across the glass */
  const streak = new THREE.Mesh(
    new THREE.PlaneGeometry(5.4, 5.4),
    new THREE.MeshBasicMaterial({
      map: streakTexture(),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  streak.position.z = -0.545;
  streak.renderOrder = 4;

  const portalCore = new THREE.Group();
  portalCore.add(portrait, vignette, streak);

  /* ── 5. engraved inscription ring (slow counter-rotation) ── */
  const inscriptionTex = inscriptionTexture();
  const inscriptionMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: inscriptionTex },
      uOpacity: { value: 0 },
    },
    vertexShader: PORTRAIT_VERT,
    fragmentShader:
      INSCRIPTION_FRAG_FN.replace("OFFSET", "0.0") + INSCRIPTION_FRAG,
    transparent: true,
    depthWrite: false,
  });
  const inscription = new THREE.Mesh(new THREE.RingGeometry(3.58, 3.8, 128), inscriptionMaterial);
  inscription.position.z = 0.05;
  inscription.renderOrder = 5;

  /* ── glow layers ── */
  const backGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(8.6, 8.6),
    new THREE.MeshBasicMaterial({
      map: radialGlowTexture("rgba(212,168,87,0.5)", "rgba(212,168,87,0)", 256),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  backGlow.position.z = -2.7;
  backGlow.renderOrder = 0;

  const ringGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 5.2),
    new THREE.MeshBasicMaterial({
      map: ringGlowTexture(),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  ringGlow.position.z = -0.42;
  ringGlow.renderOrder = 1;

  /* ── 3. orbital structures ── */
  const orbitalMaterial = new THREE.MeshStandardMaterial({
    color: GOLD,
    metalness: 1.0,
    roughness: 0.28,
    envMapIntensity: 1.4,
    transparent: true,
  });
  const markerGlowTex = radialGlowTexture("rgba(255,196,110,0.9)", "rgba(255,196,110,0)", 128);

  interface Orbital {
    group: THREE.Group;
    spinner: THREE.Group;
    speed: number;
  }
  const orbitals: Orbital[] = [];

  function makeOrbital(radius: number, tube: number, tilt: THREE.Euler, markers: number, speed: number, arc?: number) {
    const group = new THREE.Group();
    group.rotation.copy(tilt);
    const spinner = new THREE.Group();
    const ringGeo = arc
      ? new THREE.TorusGeometry(radius, tube, 10, 100, arc)
      : new THREE.TorusGeometry(radius, tube, 10, 160);
    spinner.add(new THREE.Mesh(ringGeo, orbitalMaterial));
    for (let m = 0; m < markers; m++) {
      const a = (m / markers) * Math.PI * 2;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(tube * 2.6, 10, 10), markerMat);
      dot.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(0.5, 0.5),
        new THREE.MeshBasicMaterial({
          map: markerGlowTex,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      glow.position.copy(dot.position);
      glow.material.side = THREE.DoubleSide;
      spinner.add(dot, glow);
    }
    group.add(spinner);
    group.visible = false;
    orbitals.push({ group, spinner, speed });
    return group;
  }

  const orbital1 = makeOrbital(3.88, 0.02, new THREE.Euler(1.22, 0, 0.22), 3, 0.3);
  const orbital2 = makeOrbital(4.52, 0.013, new THREE.Euler(-1.08, 0.14, -0.5), 2, -0.21);
  const orbital3 = makeOrbital(4.06, 0.03, new THREE.Euler(0.28, 0.95, 0.1), 0, 0.07, Math.PI * 0.62);

  /* ── assemble the portal ── */
  const portalGroup = new THREE.Group();
  portalGroup.add(housingGroup, portalCore, inscription, ringGlow, orbital1, orbital2, orbital3);
  portalGroup.visible = false;
  root.add(portalGroup, backGlow);

  /* ── 4. inner atmosphere — shader smoke ── */
  const smokeGroup = new THREE.Group();
  const smokeUniforms: { uTime: { value: number }; uOpacity: { value: number }; target: number }[] = [];
  function makeSmoke(opts: {
    z: number;
    scale: number;
    x?: number;
    y?: number;
    opacity: number;
    seed: number;
    drift: [number, number];
    goldAmt: number;
    goldDir: [number, number];
  }) {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: opts.seed * 10 },
        uOpacity: { value: 0 },
        uSeed: { value: opts.seed },
        uDrift: { value: new THREE.Vector2(...opts.drift) },
        uSmokeColor: { value: new THREE.Color("#191a22") },
        uGoldColor: { value: new THREE.Color("#d4a857") },
        uGoldAmt: { value: opts.goldAmt },
        uGoldDir: { value: new THREE.Vector2(...opts.goldDir) },
      },
      vertexShader: SMOKE_VERT,
      fragmentShader: SMOKE_FRAG.replace("__OCTAVES__", String(smokeOctaves)),
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(15, 15), mat);
    mesh.position.set(opts.x ?? 0, opts.y ?? 0, opts.z);
    mesh.scale.setScalar(opts.scale);
    mesh.renderOrder = opts.z < -1 ? -1 : 6;
    smokeGroup.add(mesh);
    smokeUniforms.push({ uTime: mat.uniforms.uTime, uOpacity: mat.uniforms.uOpacity, target: opts.opacity });
  }

  makeSmoke({ z: -3.6, scale: 0.85, x: 0.4, y: -0.4, opacity: 0.4, seed: 3.1, drift: [1, 0.6], goldAmt: 0.3, goldDir: [0.62, 0.55] });
  makeSmoke({ z: -2.3, scale: 0.68, x: -0.6, y: 0.2, opacity: 0.5, seed: 7.7, drift: [-0.8, 0.5], goldAmt: 0.42, goldDir: [0.6, 0.45] });
  /* the deepest veil only earns its pixels on the high tier */
  if (smokeOctaves >= 3) {
    makeSmoke({ z: -5.2, scale: 1.05, x: 0, y: 0, opacity: 0.26, seed: 1.9, drift: [0.5, -0.4], goldAmt: 0.2, goldDir: [0.6, 0.5] });
  }
  makeSmoke({ z: 2.6, scale: 0.6, x: 1.2, y: -1.2, opacity: 0.14, seed: 11.3, drift: [-1.1, 0.7], goldAmt: 0.55, goldDir: [0.42, 0.62] });

  root.add(smokeGroup);

  /* ── golden dust ── */
  const dustGroup = new THREE.Group();
  const dustGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(dustCount * 3);
  const seeds = new Float32Array(dustCount);
  const sizes = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * 6.5;
    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = Math.random() * 9.5 - 4.75;
    positions[i * 3 + 2] = Math.random() * 4 - 2.5;
    seeds[i] = Math.random();
    sizes[i] = 0.4 + Math.random() * 1.1;
  }
  dustGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  dustGeo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
  dustGeo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  const dustMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSize: { value: 4.2 },
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Color("#e9cb86") },
    },
    vertexShader: DUST_VERT,
    fragmentShader: DUST_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dust = new THREE.Points(dustGeo, dustMaterial);
  dust.renderOrder = 7;
  dustGroup.add(dust);
  root.add(dustGroup);

  /* ── pointer parallax state ── */
  const pointer = { tx: 0, ty: 0, x: 0, y: 0 };

  /* ── per-frame update — intro timeline + continuous motion ── */
  function update(e: number, dt: number) {
    /* intro ramps (spec timings) */
    const glowK = ramp(e, 0.4, 1.6);
    const smokeK = ramp(e, 0.8, 2.4);
    const portalK = ramp(e, 1.2, 2.4);
    const portraitK = ramp(e, 1.35, 2.3);
    const orbitalK = ramp(e, 1.6, 2.6);
    const dustK = ramp(e, 2.0, 3.2);
    const inscriptionK = ramp(e, 2.4, 3.4);

    /* glows */
    const backGlowMat = backGlow.material as THREE.MeshBasicMaterial;
    backGlowMat.opacity = easeOutCubic(glowK) * (0.38 + Math.sin(e * 0.6) * 0.06);
    const ringGlowMat = ringGlow.material as THREE.MeshBasicMaterial;
    ringGlowMat.opacity = easeOutCubic(portalK) * (0.24 + Math.sin(e * 0.8 + 1.2) * 0.05);

    /* smoke */
    for (const s of smokeUniforms) {
      s.uTime.value = e * 0.52;
      s.uOpacity.value = easeOutCubic(smokeK) * s.target;
    }

    /* portal emergence */
    portalGroup.visible = portalK > 0;
    if (portalGroup.visible) {
      const s = 0.9 + 0.1 * easeOutCubic(portalK);
      portalGroup.scale.setScalar(s);
    }
    portalGroup.rotation.y = e * 0.045;
    portalGroup.position.y = Math.sin(e * 0.45) * 0.07;

    /* portrait slide + reveal + reflections */
    const pEase = easeOutCubic(portraitK);
    portrait.position.z = -0.55 + 0.67 * pEase;
    vignette.position.z = portrait.position.z + 0.002;
    streak.position.z = portrait.position.z + 0.005;
    portraitMaterial.uniforms.uReveal.value = pEase;
    vignetteMaterial.uniforms.uOpacity.value = pEase * 0.5;
    const streakMat = streak.material as THREE.MeshBasicMaterial;
    const streakCycle = (e * 0.3) % 3.4;
    streak.position.x = streakCycle - 1.7;
    streak.position.y = streakCycle * 0.42 - 0.7;
    streakMat.opacity = pEase * 0.13 * Math.sin((streakCycle / 3.4) * Math.PI);

    /* inscription counter-rotation */
    inscription.rotation.z = -e * 0.03;
    inscriptionMaterial.uniforms.uOpacity.value = easeOutCubic(inscriptionK) * 0.42;

    /* orbitals */
    const oEase = easeOutBack(orbitalK);
    for (const o of orbitals) {
      o.group.visible = orbitalK > 0;
      if (o.group.visible) o.group.scale.setScalar(0.55 + 0.45 * oEase);
      o.spinner.rotation.z = e * o.speed;
    }
    orbital3.rotation.y = 0.35 * Math.sin(e * 0.16) + e * 0.05;

    /* dust */
    dustMaterial.uniforms.uTime.value = e;
    dustMaterial.uniforms.uOpacity.value = easeOutCubic(dustK) * 0.85;

    /* pointer parallax — frame-rate independent damping */
    const k = 1 - Math.exp(-dt * 2.6);
    pointer.x += (pointer.tx - pointer.x) * k;
    pointer.y += (pointer.ty - pointer.y) * k;
    camera.position.x = pointer.x * 0.52;
    camera.position.y = 0.08 - pointer.y * 0.3;
    camera.lookAt(0, 0, 0);
    portalGroup.rotation.y += pointer.x * 0.14;
    portalGroup.rotation.x = pointer.y * 0.085;
    smokeGroup.position.x = -pointer.x * 0.5;
    smokeGroup.position.y = -pointer.y * 0.28;
    dustGroup.rotation.y = -pointer.x * 0.16;

    /* breathing lights */
    keyLight.intensity = 2.4 + Math.sin(e * 0.7) * 0.3;
    keyLight.position.x = 4.5 + pointer.x * 1.6;
    keyLight.position.y = 3 + pointer.y * 1.0;
    rimLight.position.y = 2.5 + pointer.y * 1.2;
    goldTrim.envMapIntensity = 1.55 + Math.sin(e * 0.5 + 2.1) * 0.18;
  }

  /* lights (created here so update() can reach them) */
  const ambient = new THREE.AmbientLight("#221c14", 0.55);
  const keyLight = new THREE.DirectionalLight("#ffe2b0", 2.4);
  keyLight.position.set(4.5, 3, 5.5);
  const rimLight = new THREE.PointLight("#d4a857", 90, 30);
  rimLight.position.set(-5, 2.5, -4);
  const fillLight = new THREE.PointLight("#fff4e0", 20, 22);
  fillLight.position.set(1, -1, 6.5);
  const underLight = new THREE.PointLight("#a67f35", 32, 12);
  underLight.position.set(0, -4, 1);
  root.add(ambient, keyLight, rimLight, fillLight, underLight);

  function dispose() {
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mat = (mesh as unknown as { material?: THREE.Material | THREE.Material[] }).material;
      if (mat) {
        const mats = Array.isArray(mat) ? mat : [mat];
        for (const m of mats) {
          const anyMat = m as unknown as { map?: THREE.Texture };
          anyMat.map?.dispose();
          m.dispose();
        }
      }
    });
  }

  return {
    root,
    update,
    setPointer(nx: number, ny: number) {
      pointer.tx = nx;
      pointer.ty = ny;
    },
    dispose,
    portraitMaterial,
    portraitGeometry,
  };
}

/* Module-scope mutators — keeps the react-hooks immutability lint happy
   while still driving the three.js scene imperatively. */
function installEnvironment(scene: THREE.Scene, env: THREE.Texture) {
  scene.environment = env;
  scene.environmentIntensity = 0.5;
}
function clearEnvironment(scene: THREE.Scene) {
  scene.environment = null;
}
/** Module-scope GPU tweak — sharpens a texture at the renderer's max
 *  anisotropic filtering level (crisp portrait detail at grazing angles). */
function applyTextureAnisotropy(
  tex: THREE.Texture,
  gl: THREE.WebGLRenderer,
  cap: number
) {
  tex.anisotropy = Math.min(cap, gl.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
}

/* ────────────────────── R3F wiring component ──────────────────────── */

const PORTAL_CAMERA_Z = 13.2;

/* ── Quality system (v6) ─────────────────────────────────────────────
   HIGH      — capable desktops: full 3-octave smoke, 160 dust, dpr ≤1.75
   BALANCED  — modest hardware: 2-octave smoke, 110 dust, dpr ≤1.5
   Everything below that (phones, reduced-motion, software rasterizers)
   never reaches this file — the hero renders the engineered 2D portal. */
interface PortalQuality {
  dpr: [number, number];
  dustCount: number;
  smokeOctaves: number;
}

function detectPortalQuality(): PortalQuality {
  if (typeof window === "undefined") {
    return { dpr: [1, 1.5], dustCount: 110, smokeOctaves: 2 };
  }
  const cores = navigator.hardwareConcurrency ?? 8;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const wide = window.innerWidth >= 1024;
  const high = cores >= 6 && mem >= 6 && wide;
  return high
    ? { dpr: [1, 1.75], dustCount: 160, smokeOctaves: 3 }
    : { dpr: [1, 1.5], dustCount: 110, smokeOctaves: 2 };
}

function PortalRuntime({
  portraitUrl,
  onFound,
  quality,
}: {
  portraitUrl: string;
  onFound?: () => void;
  quality: PortalQuality;
}) {
  const { camera, scene, gl } = useThree();
  const [texture] = useState(() => {
    const tex = new THREE.TextureLoader().load(portraitUrl);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });

  const handles = useMemo(
    () =>
      buildOnyxPortal(texture, quality.dustCount, camera, quality.smokeOctaves),
    [texture, quality.dustCount, quality.smokeOctaves, camera]
  );

  /* environment for physically convincing metals (offline-safe) */
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    installEnvironment(scene, env);
    room.dispose?.();
    pmrem.dispose();
    return () => {
      env.dispose();
      clearEnvironment(scene);
    };
  }, [gl, scene]);

  /* sharpen the portrait: max anisotropy = crisp detail at grazing angles */
  useEffect(() => {
    applyTextureAnisotropy(texture, gl, 8);
  }, [gl, texture]);

  /* cover-fit the portrait once its real dimensions are known */
  useEffect(() => {
    const applyAspect = () => {
      const img = texture.image as { width?: number; height?: number } | undefined;
      if (img?.width && img?.height) {
        applyCoverUVs(handles.portraitGeometry, img.width / img.height);
      }
    };
    if (texture.image) applyAspect();
    texture.addEventListener("load", applyAspect);
    return () => texture.removeEventListener("load", applyAspect);
  }, [texture, handles]);

  /* pointer parallax — fine pointers only */
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const onMove = (ev: PointerEvent) => {
      handles.setPointer(
        (ev.clientX / window.innerWidth) * 2 - 1,
        (ev.clientY / window.innerHeight) * 2 - 1
      );
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [handles]);

  useEffect(() => () => handles.dispose(), [handles]);

  /* ONE useFrame subscriber (v6): the scene clock and the update previously
     lived in two separate subscribers — now a single callback advances time
     and drives the choreography. */
  const clockRef = useRef(0);
  useEffect(() => {
    /* ?portalfast=1 skips the choreography (QA / screenshots). */
    try {
      clockRef.current = new URLSearchParams(window.location.search).has("portalfast")
        ? 6
        : 0;
    } catch {
      clockRef.current = 0;
    }
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    clockRef.current += dt;
    handles.update(clockRef.current, dt);
  });

  return (
    <primitive
      object={handles.root}
      onClick={
        onFound
          ? (ev: { stopPropagation: () => void }) => {
              ev.stopPropagation();
              onFound();
            }
          : undefined
      }
    />
  );
}

/**
 * Detect CPU/software rasterizers (SwiftShader, llvmpipe, headless VMs).
 * The portal is light for any real GPU, but software rendering freezes the
 * whole page — those visitors get the engineered 2D portal instead.
 * Escape hatch: append ?portal3d=1 to force the WebGL path (demos/QA).
 */
function isSoftwareRenderer(): boolean {
  try {
    if (typeof window === "undefined") return false;
    if (new URLSearchParams(window.location.search).has("portal3d")) return false;
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") ?? canvas.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const name = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
      : String(gl.getParameter(gl.RENDERER));
    const lose = gl.getExtension("WEBGL_lose_context");
    lose?.loseContext();
    return /swiftshader|llvmpipe|softpipe|lavapipe|software|basic render/i.test(name);
  } catch {
    return true;
  }
}

/**
 * Desktop-capable cinematic portal. Default-exported and dynamically
 * imported (ssr: false) by the hero so the server bundle stays clean.
 *
 * v6 performance rescue — the renderer now SLEEPS:
 *  - frameloop flips to "never" while the portal is scrolled off-screen
 *    (IntersectionObserver) or the tab is hidden (visibilitychange);
 *    the canvas keeps its last painted frame — never goes blank
 *  - capability-based quality tiers (dpr, dust count, smoke octaves)
 */
export default function OnyxPortalScene({
  portraitUrl,
  onFound,
}: {
  portraitUrl: string;
  onFound?: () => void;
}) {
  const [software, setSoftware] = useState(false);
  const [running, setRunning] = useState(true);
  const [quality] = useState<PortalQuality>(detectPortalQuality);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSoftware(isSoftwareRenderer());
  }, []);

  /* Sleep when the hero leaves the viewport or the tab is hidden. */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let visible = true;
    let tabVisible = !document.hidden;
    const apply = () => setRunning(visible && tabVisible);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        apply();
      },
      { threshold: 0.02 }
    );
    io.observe(el);

    const onVisibility = () => {
      tabVisible = !document.hidden;
      apply();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  if (software) {
    /* graceful degradation — same centerpiece, rendered in CSS */
    return <PortalFallback profileImage={portraitUrl} onInspect={onFound} />;
  }

  return (
    <GemErrorBoundary>
      <div ref={containerRef} className="h-full w-full">
        <Canvas
          camera={{ position: [0, 0.08, PORTAL_CAMERA_Z], fov: 38, near: 0.1, far: 60 }}
          dpr={quality.dpr}
          frameloop={running ? "always" : "never"}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          style={{ width: "100%", height: "100%" }}
        >
          <PortalRuntime
            portraitUrl={portraitUrl}
            onFound={onFound}
            quality={quality}
          />
        </Canvas>
      </div>
    </GemErrorBoundary>
  );
}
