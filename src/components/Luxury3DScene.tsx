import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BrandWordmark } from './BrandWordmark';

interface Luxury3DSceneProps {
  variant?: 'hero-crest' | 'atelier-arch';
  tone?: 'dark' | 'light';
  className?: string;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererString = String(
      gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || ''
    ).toLowerCase();
    return /llvmpipe|swiftshader|softpipe|mesa offscreen|angle.*swiftshader/.test(
      rendererString
    );
  } catch {
    return true;
  }
}

function buildSculptedArchGeometry(
  innerW: number,
  innerH: number,
  thickness: number,
  depth: number
) {
  const outerW = innerW + thickness;
  const outerH = innerH + thickness;

  const shape = new THREE.Shape();
  shape.moveTo(-outerW, 0);
  shape.lineTo(-outerW, innerH * 0.56);
  shape.bezierCurveTo(-outerW, outerH * 0.92, -outerW * 0.45, outerH, 0, outerH * 1.06);
  shape.bezierCurveTo(outerW * 0.45, outerH, outerW, outerH * 0.92, outerW, innerH * 0.56);
  shape.lineTo(outerW, 0);
  shape.lineTo(innerW, 0);
  shape.lineTo(innerW, innerH * 0.56);
  shape.bezierCurveTo(innerW, innerH * 0.88, innerW * 0.42, innerH * 0.96, 0, innerH);
  shape.bezierCurveTo(-innerW * 0.42, innerH * 0.96, -innerW, innerH * 0.88, -innerW, innerH * 0.56);
  shape.lineTo(-innerW, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    curveSegments: 32,
  });
  geo.center();
  return geo;
}

function buildSilkRibbonGeometry(amplitude: number) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.48, -0.58 * amplitude, -0.25),
    new THREE.Vector3(-0.76, -0.28 * amplitude, 0.24),
    new THREE.Vector3(0.02, -0.68 * amplitude, 0.36),
    new THREE.Vector3(0.84, -0.24 * amplitude, 0.08),
    new THREE.Vector3(1.48, -0.54 * amplitude, -0.26),
  ]);
  const geo = new THREE.TubeGeometry(curve, 64, 0.036, 12, false);
  geo.scale(1, 0.3, 1.9);
  return geo;
}

/**
 * Pure sculptural Architectural Arch, Faceted Crystal Prism & Flowing Silk Wave 3D visual.
 * Contains zero MS monogram letters or logo geometry.
 */
export function Luxury3DScene({
  variant = 'atelier-arch',
  tone = 'light',
  className = '',
}: Luxury3DSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallbackMode, setFallbackMode] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || reducedMotion) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: isSoftwareGl ? 'low-power' : 'high-performance',
      });
    } catch {
      setFallbackMode(true);
      return;
    }

    const width = Math.max(container.clientWidth, 180);
    const height = Math.max(container.clientHeight, 180);
    const maxDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);

    renderer.setPixelRatio(maxDpr);
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = false;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);
    camera.position.set(0, 0.06, variant === 'atelier-arch' ? 4.4 : 4.0);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;

    const hemiLight = new THREE.HemisphereLight(
      tone === 'dark' ? 0xf8f4ec : 0xffffff,
      0x29211c,
      tone === 'dark' ? 0.78 : 1.05
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.05);
    keyLight.position.set(3.2, 4.1, 4.4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe8dcc8, 1.15);
    rimLight.position.set(-3.4, -1.6, -2.6);
    scene.add(rimLight);

    // Royal Champagne, Antique Bronze, Pearl Ivory & Silk materials
    const champagneMetal = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#C2A477'),
      metalness: 0.92,
      roughness: 0.22,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.35,
    });

    const bronzeAccent = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#806747'),
      metalness: 0.88,
      roughness: 0.3,
      clearcoat: 0.45,
      envMapIntensity: 1.2,
    });

    const silkMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#E8DCC8'),
      metalness: 0.06,
      roughness: 0.46,
      sheen: 0.85,
      sheenRoughness: 0.35,
      sheenColor: new THREE.Color('#F8F4EC'),
      transparent: true,
      opacity: 0.84,
    });

    const crystalPrismMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#F8F4EC'),
      metalness: 0.15,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const geometriesToDispose: THREE.BufferGeometry[] = [];
    const materialsToDispose: THREE.Material[] = [
      champagneMetal,
      bronzeAccent,
      silkMaterial,
      crystalPrismMaterial,
    ];

    // Primary Sculptural Architectural Arch + Nested Inner Arch
    const outerArchGeo = buildSculptedArchGeometry(1.08, 1.72, 0.06, 0.06);
    const innerArchGeo = buildSculptedArchGeometry(0.76, 1.26, 0.032, 0.04);
    const silkRibbonGeo = buildSilkRibbonGeometry(1.0);
    const secondSilkGeo = buildSilkRibbonGeometry(0.65);
    const prismGeo = new THREE.OctahedronGeometry(0.24, 0);
    const ringGeo = new THREE.TorusGeometry(0.42, 0.014, 14, 64);
    const pearlGeo = new THREE.SphereGeometry(0.045, 20, 20);

    geometriesToDispose.push(
      outerArchGeo,
      innerArchGeo,
      silkRibbonGeo,
      secondSilkGeo,
      prismGeo,
      ringGeo,
      pearlGeo
    );

    const outerArch = new THREE.Mesh(outerArchGeo, champagneMetal);
    outerArch.position.set(0, 0, -0.2);

    const innerArch = new THREE.Mesh(innerArchGeo, bronzeAccent);
    innerArch.position.set(0, -0.08, 0.02);

    // Suspended Faceted Crystal & Halo Ring Sculpture (non-letter centerpiece)
    const centerSculpture = new THREE.Group();
    const crystalCore = new THREE.Mesh(prismGeo, crystalPrismMaterial);
    crystalCore.scale.set(0.85, 1.35, 0.85);
    const haloRing = new THREE.Mesh(ringGeo, champagneMetal);
    haloRing.rotation.x = Math.PI * 0.36;
    centerSculpture.add(crystalCore, haloRing);
    centerSculpture.position.set(0, 0.12, 0.18);

    // Flowing Champagne Silk Waves
    const silkMain = new THREE.Mesh(silkRibbonGeo, silkMaterial);
    silkMain.position.set(0, -0.2, 0.04);

    const silkSecondary = new THREE.Mesh(secondSilkGeo, silkMaterial);
    silkSecondary.position.set(0, -0.45, -0.14);
    silkSecondary.rotation.y = Math.PI * 0.14;

    // Restrained floating architectural pearls
    const orb1 = new THREE.Mesh(pearlGeo, crystalPrismMaterial);
    orb1.position.set(-1.12, 0.56, 0.22);
    const orb2 = new THREE.Mesh(pearlGeo, champagneMetal);
    orb2.position.set(1.1, -0.28, 0.24);
    orb2.scale.setScalar(0.82);

    if (variant === 'hero-crest') {
      outerArch.scale.setScalar(0.86);
      innerArch.scale.setScalar(0.86);
      centerSculpture.scale.setScalar(0.92);
      rootGroup.add(outerArch, innerArch, centerSculpture, orb1, orb2);
    } else {
      rootGroup.add(
        outerArch,
        innerArch,
        centerSculpture,
        silkMain,
        silkSecondary,
        orb1,
        orb2
      );
    }

    let targetRotX = 0;
    let targetRotY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      targetRotY = THREE.MathUtils.clamp(nx * 0.28, -0.32, 0.32);
      targetRotX = THREE.MathUtils.clamp(ny * 0.15, -0.18, 0.18);
    };

    const handlePointerLeave = () => {
      targetRotX = 0;
      targetRotY = 0;
    };

    container.addEventListener('pointermove', handlePointerMove, { passive: true });
    container.addEventListener('pointerleave', handlePointerLeave);

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(entry.contentRect.width, 120);
      const h = Math.max(entry.contentRect.height, 120);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let contextLost = false;
    const onContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      setFallbackMode(true);
    };
    const onContextRestored = () => {
      contextLost = false;
      setFallbackMode(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let isInView = true;
    const io = new IntersectionObserver(
      (entries) => {
        isInView = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (contextLost || document.hidden || !isInView) {
        lastTime = now;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      const baseSpin = Math.sin(elapsed * 0.32) * 0.22;
      rootGroup.rotation.y = THREE.MathUtils.damp(
        rootGroup.rotation.y,
        baseSpin + targetRotY,
        3.5,
        dt
      );
      rootGroup.rotation.x = THREE.MathUtils.damp(
        rootGroup.rotation.x,
        targetRotX,
        3.5,
        dt
      );

      centerSculpture.position.y = 0.12 + Math.sin(elapsed * 0.85) * 0.03;
      crystalCore.rotation.y = elapsed * 0.26;
      haloRing.rotation.z = elapsed * 0.18;

      orb1.position.y = 0.56 + Math.sin(elapsed * 1.05) * 0.05;
      orb2.position.y = -0.28 + Math.cos(elapsed * 0.9) * 0.045;
      silkMain.rotation.z = Math.sin(elapsed * 0.55) * 0.035;
      silkSecondary.rotation.z = Math.cos(elapsed * 0.48) * 0.03;

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      envTexture.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
    };
  }, [variant, tone, reducedMotion]);

  if (fallbackMode || reducedMotion) {
    return (
      <div
        className={`relative flex items-center justify-center ${className}`}
        aria-hidden="true"
      >
        <div className="relative flex flex-col items-center justify-center rounded-t-full border border-[#C2A477]/45 px-8 py-10">
          <div className="pointer-events-none absolute inset-2 rounded-t-full border border-[#C2A477]/20" />
          <BrandWordmark variant="crest" tone={tone} />
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={`relative select-none ${className}`}
      aria-label="Maison Shamima Sculptural Architectural Arch and Silk Study"
      role="img"
    />
  );
}
