import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const stage = document.querySelector('[data-car-viewer]');
const canRenderModel =
  !window.matchMedia('(max-width: 640px)').matches &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  (navigator.deviceMemory || 4) > 2;

if (stage && !canRenderModel) stage.classList.add('has-error');

if (stage && canRenderModel) {
  const canvas = stage.querySelector('canvas');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.set(0, 1.35, 6.6);
  camera.lookAt(0, 0.05, 0);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x071324, 1.9));

  const key = new THREE.DirectionalLight(0xffffff, 3.4);
  key.position.set(-3.5, 5.5, 4.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -4;
  key.shadow.camera.right = 4;
  key.shadow.camera.top = 4;
  key.shadow.camera.bottom = -4;
  key.shadow.radius = 6;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x38bdf8, 3.0);
  rim.position.set(4.5, 2.2, -3.5);
  scene.add(rim);

  const fill = new THREE.PointLight(0x60a5fa, 12, 12);
  fill.position.set(-2.5, 1.1, 3.8);
  scene.add(fill);

  const rig = new THREE.Group();
  rig.position.set(0, -0.45, 0);
  scene.add(rig);

  let model = null;
  let scaledHalf = new THREE.Vector3(1.5, 0.5, 0.7);
  let frame = 0;
  let visible = true;
  let paused = false;

  // 4 well-separated diagnostic anchor points in rig-local space so every pin stays fixed on the car
  const pins = [
    { selector: '.pin-ecu', sx: -0.35, sy: 0.92, sz: 0.45 },
    { selector: '.pin-chassis', sx: 0.25, sy: 1.05, sz: -0.45 },
    { selector: '.pin-engine', sx: -0.78, sy: 0.28, sz: -0.55 },
    { selector: '.pin-docs', sx: 0.78, sy: 0.42, sz: 0.55 }
  ]
    .map((pin) => ({ ...pin, el: document.querySelector(pin.selector) }))
    .filter((pin) => pin.el);

  pins.forEach((pin) => {
    pin.el.addEventListener('pointerenter', () => { paused = true; });
    pin.el.addEventListener('pointerleave', () => { paused = false; });
  });

  function resize() {
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    camera.position.z = rect.width < 680 ? 7.6 : 6.6;
    camera.lookAt(0, 0.05, 0);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  const loader = new FBXLoader();
  const assetPath = '/static/models/mclaren/';
  loader.setResourcePath(assetPath);
  loader.load(
    assetPath + 'FINAL_MODEL.fbx',
    (object) => {
      model = object;
      model.traverse((part) => {
        if (!part.isMesh) return;
        part.castShadow = true;
        part.receiveShadow = true;
        if (part.material) {
          const materials = Array.isArray(part.material) ? part.material : [part.material];
          materials.forEach((material) => {
            if (material.map) material.map.colorSpace = THREE.SRGBColorSpace;
            if ('metalness' in material) material.metalness = Math.min(material.metalness || 0.35, 0.78);
            if ('roughness' in material) material.roughness = Math.max(material.roughness || 0.25, 0.2);
            material.needsUpdate = true;
          });
        }
      });

      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const s = 3.25 / Math.max(size.x, size.y, size.z);
      scaledHalf.set(size.x * s * 0.5, size.y * s, size.z * s * 0.5);

      model.scale.setScalar(s);
      model.position.set(-center.x * s, -box.min.y * s, -center.z * s);
      rig.add(model);

      // Grounded studio contact shadow
      const shadowGround = new THREE.Mesh(
        new THREE.PlaneGeometry(10, 10),
        new THREE.ShadowMaterial({ color: 0x010712, opacity: 0.5 })
      );
      shadowGround.rotation.x = -Math.PI / 2;
      shadowGround.position.y = -0.01;
      shadowGround.receiveShadow = true;
      rig.add(shadowGround);

      // Subtle architectural studio turntable ring
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.95, 1.98, 96),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -0.005;
      rig.add(ring);

      stage.classList.add('is-ready');
      pins.forEach((pin) => {
        pin.el.dataset.carHotspot = 'true';
        pin.el.classList.remove('is-occluded');
      });
      render();
    },
    undefined,
    (error) => {
      console.warn('CarFolio 3D model could not be loaded; showing the blueprint fallback.', error);
      stage.classList.add('has-error');
    }
  );

  const stageObserver = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible && model && !frame) render();
    },
    { threshold: 0.01 }
  );
  stageObserver.observe(stage);

  let angle = -0.55;
  let lastTime = 0;

  function render(now = performance.now()) {
    if (!model || !visible) {
      frame = 0;
      return;
    }
    frame = requestAnimationFrame(render);

    const dt = Math.min((now - (lastTime || now)) * 0.001, 0.05);
    lastTime = now;

    // Smooth studio turntable rotation matching the hero 3D car
    if (!paused) {
      angle += dt * 0.16;
    }
    rig.rotation.y = angle;
    rig.updateMatrixWorld(true);
    renderer.render(scene, camera);

    const rect = stage.getBoundingClientRect();

    pins.forEach((pin) => {
      const point = new THREE.Vector3(
        scaledHalf.x * pin.sx,
        scaledHalf.y * pin.sy,
        scaledHalf.z * pin.sz
      );
      rig.localToWorld(point);
      point.project(camera);

      const rawX = (point.x * 0.5 + 0.5) * rect.width;
      const rawY = (-0.5 * point.y + 0.5) * rect.height;
      const px = Math.min(Math.max(rawX, 95), rect.width - 95);
      const py = Math.min(Math.max(rawY, 34), rect.height - 34);

      pin.el.classList.remove('is-occluded');
      pin.el.style.left = px + 'px';
      pin.el.style.top = py + 'px';
      pin.el.style.right = 'auto';
      pin.el.style.bottom = 'auto';
    });
  }
}
