"use client";

import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import * as THREE from "three";
import type { CoreMode } from "./core-types";

type KitsuneCoreCanvasProps = {
  mode: CoreMode;
  spinning: boolean;
  onFail: () => void;
  onToggleSpin: () => void;
};

type SceneApi = {
  setMode: (mode: CoreMode) => void;
  setSpinning: (spinning: boolean) => void;
  nudge: (deltaX: number, deltaY: number) => void;
};

type ModeStyle = {
  bodyColor: number;
  metalness: number;
  roughness: number;
  envMapIntensity: number;
  bodyVisible: boolean;
  wireOpacity: number;
  gemColor: number;
};

const MODE_STYLES: Record<CoreMode, ModeStyle> = {
  chrome: {
    bodyColor: 0xe2e2e2,
    metalness: 1,
    roughness: 0.12,
    envMapIntensity: 1.2,
    bodyVisible: true,
    wireOpacity: 0.13,
    gemColor: 0xffffff,
  },
  ink: {
    bodyColor: 0x050505,
    metalness: 0.92,
    roughness: 0.2,
    envMapIntensity: 1.85,
    bodyVisible: true,
    wireOpacity: 0.42,
    gemColor: 0x8f8f8f,
  },
  wire: {
    bodyColor: 0x050505,
    metalness: 0.9,
    roughness: 0.2,
    envMapIntensity: 1,
    bodyVisible: false,
    wireOpacity: 0.95,
    gemColor: 0xffffff,
  },
};

/** Small deterministic PRNG so the particle cloud is identical on every visit. */
function createRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Raw Three.js scene: a chrome torus knot with a wire cage, orbiting shards and
 * a small crystal at its heart. Rendered only on the client.
 */
export default function KitsuneCoreCanvas({
  mode,
  spinning,
  onFail,
  onToggleSpin,
}: KitsuneCoreCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<SceneApi | null>(null);
  const draggingRef = useRef<{ pointerId: number; x: number; y: number } | null>(null);

  const initialPropsRef = useRef({ mode, spinning });
  const onFailRef = useRef(onFail);
  const onToggleSpinRef = useRef(onToggleSpin);

  useEffect(() => {
    onFailRef.current = onFail;
  }, [onFail]);

  useEffect(() => {
    onToggleSpinRef.current = onToggleSpin;
  }, [onToggleSpin]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    let failReported = false;
    const reportFailure = () => {
      if (!failReported) {
        failReported = true;
        onFailRef.current();
      }
    };

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      reportFailure();
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;

    const canvas = renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.setAttribute("aria-hidden", "true");
    canvas.addEventListener("webglcontextlost", handleContextLost);
    container.appendChild(canvas);

    function handleContextLost(event: Event) {
      event.preventDefault();
      reportFailure();
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
    const clockStart = performance.now();

    // ---------------------------------------------------------------------
    // Studio environment: a black room with white softboxes, baked to PMREM.
    // Everything is grayscale, which keeps chrome reflections strictly monochrome.
    // ---------------------------------------------------------------------
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x020202);
    const envGeometry = new THREE.PlaneGeometry(1, 1);
    const envMaterials: THREE.MeshBasicMaterial[] = [];
    const softboxes: Array<{
      position: [number, number, number];
      rotation: [number, number, number];
      scale: [number, number];
      intensity: number;
    }> = [
      { position: [0, 5, 1], rotation: [Math.PI / 2, 0, 0], scale: [11, 2.2], intensity: 11 },
      { position: [5, 0.8, 1], rotation: [0, -Math.PI / 2, 0], scale: [2.3, 7], intensity: 9 },
      { position: [-5, -0.6, 0], rotation: [0, Math.PI / 2, 0], scale: [2.6, 5.5], intensity: 4 },
      { position: [0, -4.4, 1], rotation: [-Math.PI / 2, 0, 0], scale: [6.5, 1.3], intensity: 1.6 },
      { position: [0, 0.7, -5], rotation: [0, 0, 0], scale: [6, 3.5], intensity: 2.6 },
      { position: [0, 0.2, 5.5], rotation: [0, Math.PI, 0], scale: [3.4, 2.2], intensity: 2.2 },
    ];

    for (const box of softboxes) {
      const material = new THREE.MeshBasicMaterial({
        color: new THREE.Color(1, 1, 1).multiplyScalar(box.intensity),
        side: THREE.FrontSide,
      });
      envMaterials.push(material);
      const panel = new THREE.Mesh(envGeometry, material);
      panel.position.set(...box.position);
      panel.rotation.set(...box.rotation);
      panel.scale.set(box.scale[0], box.scale[1], 1);
      envScene.add(panel);
    }

    const environmentTarget = pmrem.fromScene(envScene, 0.035);
    scene.environment = environmentTarget.texture;
    pmrem.dispose();
    envGeometry.dispose();
    for (const material of envMaterials) {
      material.dispose();
    }

    // ---------------------------------------------------------------------
    // Lighting
    // ---------------------------------------------------------------------
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(4, 5, 6);
    const rimLight = new THREE.DirectionalLight(0xffffff, 1.5);
    rimLight.position.set(-5, 2, -4);
    scene.add(ambientLight, keyLight, rimLight);

    // ---------------------------------------------------------------------
    // Geometry
    // ---------------------------------------------------------------------
    const root = new THREE.Group();
    scene.add(root);

    const rotator = new THREE.Group();
    root.add(rotator);

    const knotGeometry = new THREE.TorusKnotGeometry(1.02, 0.33, 220, 32, 2, 3);
    const wireGeometry = new THREE.TorusKnotGeometry(1.02, 0.33, 130, 12, 2, 3);
    const wireframeGeometry = new THREE.WireframeGeometry(wireGeometry);
    wireGeometry.dispose();

    const knotMaterial = new THREE.MeshStandardMaterial({
      color: MODE_STYLES.chrome.bodyColor,
      metalness: MODE_STYLES.chrome.metalness,
      roughness: MODE_STYLES.chrome.roughness,
      envMapIntensity: MODE_STYLES.chrome.envMapIntensity,
    });
    const knotMesh = new THREE.Mesh(knotGeometry, knotMaterial);
    rotator.add(knotMesh);

    const wireMaterial = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: MODE_STYLES.chrome.wireOpacity,
      depthWrite: false,
    });
    const wireCage = new THREE.LineSegments(wireframeGeometry, wireMaterial);
    wireCage.scale.setScalar(1.004);
    rotator.add(wireCage);

    // A small faceted core suspended in the middle of the knot.
    const gemGeometry = new THREE.IcosahedronGeometry(0.24, 0);
    const gemMaterial = new THREE.MeshStandardMaterial({
      color: MODE_STYLES.chrome.gemColor,
      metalness: 1,
      roughness: 0.08,
      envMapIntensity: 1.5,
    });
    const coreGem = new THREE.Mesh(gemGeometry, gemMaterial);
    root.add(coreGem);

    // Orbiting ink shards.
    const shardsGroup = new THREE.Group();
    root.add(shardsGroup);
    const shardGeometry = new THREE.OctahedronGeometry(0.085, 0);
    const shardMaterial = new THREE.MeshStandardMaterial({
      color: 0xdadada,
      metalness: 0.9,
      roughness: 0.18,
      envMapIntensity: 1.25,
    });
    const shardCount = 7;
    const shards: THREE.Mesh[] = [];
    for (let index = 0; index < shardCount; index += 1) {
      const angle = (index / shardCount) * Math.PI * 2 + 0.4;
      const radius = 1.86 + (index % 3) * 0.16;
      const height = Math.sin(index * 2.1) * 0.72;
      const shard = new THREE.Mesh(shardGeometry, shardMaterial);
      shard.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
      const scale = 0.8 + (index % 3) * 0.25;
      shard.scale.setScalar(scale);
      shard.rotation.set(index * 0.7, index * 0.4, index * 0.2);
      shards.push(shard);
      shardsGroup.add(shard);
    }

    // Thin orbit rings, like a wireframe gyroscope around the knot.
    const ringGeometryA = new THREE.TorusGeometry(2.06, 0.006, 6, 200);
    const ringGeometryB = new THREE.TorusGeometry(2.32, 0.0045, 6, 200);
    const ringMaterialA = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const ringMaterialB = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    });
    const ringA = new THREE.Mesh(ringGeometryA, ringMaterialA);
    ringA.rotation.set(1.12, 0.18, 0);
    const ringB = new THREE.Mesh(ringGeometryB, ringMaterialB);
    ringB.rotation.set(-0.98, -0.35, 0.4);
    root.add(ringA, ringB);

    // Dust of white points around the object.
    const random = createRandom(0x9e3779b9);
    const pointCount = 170;
    const pointPositions = new Float32Array(pointCount * 3);
    for (let index = 0; index < pointCount; index += 1) {
      const radius = 2.0 + random() * 0.75;
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(2 * random() - 1);
      pointPositions[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
      pointPositions[index * 3 + 1] = radius * Math.cos(phi) * 0.75;
      pointPositions[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    const pointsGeometry = new THREE.BufferGeometry();
    pointsGeometry.setAttribute("position", new THREE.BufferAttribute(pointPositions, 3));
    const pointsMaterial = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.022,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    const points = new THREE.Points(pointsGeometry, pointsMaterial);
    root.add(points);

    // ---------------------------------------------------------------------
    // Interaction and render state
    // ---------------------------------------------------------------------
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let currentMode = initialPropsRef.current.mode;
    let autoSpin = initialPropsRef.current.spinning;
    let targetRotX = -0.26;
    let targetRotY = 0.58;
    let currentRotX = targetRotX;
    let currentRotY = targetRotY;
    let lastInteraction = -Infinity;
    let isVisible = true;
    let documentVisible = !document.hidden;
    let running = false;
    let disposed = false;
    let frameId = 0;
    let previousTime = clockStart;

    const applyMode = (nextMode: CoreMode) => {
      currentMode = nextMode;
      const style = MODE_STYLES[nextMode];
      knotMaterial.color.setHex(style.bodyColor);
      knotMaterial.metalness = style.metalness;
      knotMaterial.roughness = style.roughness;
      knotMaterial.envMapIntensity = style.envMapIntensity;
      knotMaterial.needsUpdate = true;
      knotMesh.visible = style.bodyVisible;
      wireMaterial.opacity = style.wireOpacity;
      gemMaterial.color.setHex(style.gemColor);
    };

    applyMode(currentMode);

    apiRef.current = {
      setMode: applyMode,
      setSpinning: (nextSpinning: boolean) => {
        autoSpin = nextSpinning;
        if (nextSpinning) {
          lastInteraction = -Infinity;
        }
      },
      nudge: (deltaX: number, deltaY: number) => {
        targetRotY += deltaX * 0.0072;
        targetRotX = THREE.MathUtils.clamp(targetRotX + deltaY * 0.0054, -1.05, 1.05);
        lastInteraction = performance.now();
      },
    };

    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (width === 0 || height === 0) {
        return;
      }

      const aspect = width / height;
      const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
      const fitDistance = 2.32 / (Math.tan(halfFov) * Math.max(aspect, 0.35));
      camera.aspect = aspect;
      camera.position.set(0, 0, Math.max(6.4, fitDistance));
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };

    resize();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = entry ? entry.isIntersecting : true;
        if (isVisible) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.01 },
    );
    intersectionObserver.observe(container);

    const handleVisibilityChange = () => {
      documentVisible = !document.hidden;
      if (documentVisible) {
        startLoop();
      } else {
        stopLoop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    function stopLoop() {
      running = false;
      window.cancelAnimationFrame(frameId);
      frameId = 0;
    }

    function startLoop() {
      if (disposed || running || !isVisible || !documentVisible) {
        return;
      }
      running = true;
      // Reset the clock so returning to the section never produces a huge delta.
      previousTime = performance.now();
      frameId = window.requestAnimationFrame(renderFrame);
    }

    function renderFrame(now: number) {
      if (!running || !isVisible || !documentVisible) {
        running = false;
        return;
      }

      frameId = window.requestAnimationFrame(renderFrame);

      const delta = Math.min(Math.max((now - previousTime) / 1000, 0), 0.05);
      previousTime = now;

      const elapsed = (now - clockStart) / 1000;
      const ambientMotion = !prefersReducedMotion || autoSpin;
      const canAutoSpin = autoSpin && draggingRef.current === null && now - lastInteraction > 700;
      if (canAutoSpin) {
        targetRotY += delta * 0.3;
      }

      const damping = 1 - Math.exp(-delta * 8.5);
      currentRotX += (targetRotX - currentRotX) * damping;
      currentRotY += (targetRotY - currentRotY) * damping;
      rotator.rotation.set(currentRotX, currentRotY, 0);

      if (ambientMotion) {
        const time = elapsed;
        root.position.y = Math.sin(time * 0.8) * 0.045;
        coreGem.rotation.x = time * 0.32;
        coreGem.rotation.y = -time * 0.46;
        shardsGroup.rotation.y = time * 0.12;
        shardsGroup.rotation.x = Math.sin(time * 0.34) * 0.16;
        shards.forEach((shard, index) => {
          shard.rotation.x += delta * (0.22 + index * 0.035);
          shard.rotation.y += delta * (0.18 + index * 0.025);
        });
        ringA.rotation.z = time * 0.16;
        ringB.rotation.z = -time * 0.11;
        points.rotation.y = time * 0.045;
      }

      ringMaterialA.opacity = currentMode === "wire" ? 0.42 : 0.34;
      ringMaterialB.opacity = currentMode === "wire" ? 0.26 : 0.2;

      renderer.render(scene, camera);
    }

    startLoop();

    return () => {
      disposed = true;
      stopLoop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      apiRef.current = null;
      draggingRef.current = null;

      knotGeometry.dispose();
      wireframeGeometry.dispose();
      gemGeometry.dispose();
      shardGeometry.dispose();
      ringGeometryA.dispose();
      ringGeometryB.dispose();
      pointsGeometry.dispose();

      knotMaterial.dispose();
      wireMaterial.dispose();
      gemMaterial.dispose();
      shardMaterial.dispose();
      ringMaterialA.dispose();
      ringMaterialB.dispose();
      pointsMaterial.dispose();
      environmentTarget.dispose();

      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
    // The scene is created once per mount. Mode and spin changes flow through apiRef.
  }, []);

  useEffect(() => {
    apiRef.current?.setMode(mode);
  }, [mode]);

  useEffect(() => {
    apiRef.current?.setSpinning(spinning);
  }, [spinning]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }

    draggingRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = draggingRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    const deltaX = event.clientX - drag.x;
    const deltaY = event.clientY - drag.y;
    drag.x = event.clientX;
    drag.y = event.clientY;
    apiRef.current?.nudge(deltaX, deltaY);
  };

  const stopDragging = (event: PointerEvent<HTMLDivElement>) => {
    const drag = draggingRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    draggingRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      apiRef.current?.nudge(-22, 0);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      apiRef.current?.nudge(22, 0);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      apiRef.current?.nudge(0, -22);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      apiRef.current?.nudge(0, 22);
    } else if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      onToggleSpinRef.current();
    }
  };

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="application"
      aria-roledescription="interactive 3D viewer"
      aria-label="Kitsune Core, an interactive monochrome 3D torus knot. Drag or use the arrow keys to rotate it. Press Space to pause or resume the automatic spin."
      data-testid="core-canvas"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      onLostPointerCapture={stopDragging}
      onKeyDown={handleKeyDown}
      className="absolute inset-0 z-10 cursor-grab touch-pan-y select-none rounded-[2rem] active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white/80"
    />
  );
}
