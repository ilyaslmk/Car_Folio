import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* Hero background: studio-lit 3D McLaren showcase with grounded shadow and subtle parallax. */
const stage = document.querySelector('[data-hero-car]');
const lowPower =
  window.matchMedia('(max-width: 640px)').matches ||
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  (navigator.deviceMemory || 4) <= 2;

if (stage && lowPower) stage.classList.add('has-error');

if (stage && !lowPower) {
  try {
    const CAR_SIZE = 4.2;
    const OFFSET_X = 0;
    const OFFSET_Y = -0.62;

    const canvas = stage.querySelector('canvas');
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(0, 1.4, 7.0);
    camera.lookAt(0, -0.1, 0);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    // Three-point automotive studio lighting
    scene.add(new THREE.HemisphereLight(0xd8ecff, 0x071324, 1.7));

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

    const rim = new THREE.DirectionalLight(0x38bdf8, 3.2);
    rim.position.set(4.5, 2.2, -3.5);
    scene.add(rim);

    const fill = new THREE.PointLight(0x60a5fa, 12, 12);
    fill.position.set(-2.5, 1.1, 3.8);
    scene.add(fill);

    const rig = new THREE.Group();
    scene.add(rig);

    let model = null;
    let visible = true;
    let frame = 0;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    function resize() {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      const wide = rect.width > 980;
      rig.userData.baseY = OFFSET_Y - (wide ? 0 : 0.22);
      rig.position.set(wide ? OFFSET_X : 0, rig.userData.baseY, 0);
      rig.scale.setScalar(wide ? 1 : 0.82);
    }
    new ResizeObserver(resize).observe(stage);
    resize();

    // Smooth camera/turntable mouse parallax
    stage.parentElement.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      pointer.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      pointer.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });

    const loader = new FBXLoader();
    const assetPath = '/static/models/mclaren/';
    loader.setResourcePath(assetPath);
    loader.load(assetPath + 'FINAL_MODEL.fbx', (object) => {
      model = object;
      model.traverse((part) => {
        if (!part.isMesh || !part.material) return;
        part.castShadow = true;
        part.receiveShadow = true;
        (Array.isArray(part.material) ? part.material : [part.material]).forEach((m) => {
          if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
          if ('metalness' in m) m.metalness = Math.min(m.metalness || 0.35, 0.78);
          if ('roughness' in m) m.roughness = Math.max(m.roughness || 0.25, 0.2);
          m.needsUpdate = true;
        });
      });

      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const s = CAR_SIZE / Math.max(size.x, size.y, size.z);
      model.scale.setScalar(s);
      model.position.set(-center.x * s, -box.min.y * s, -center.z * s);
      rig.add(model);

      // Grounded studio contact shadow
      const shadowGround = new THREE.Mesh(
        new THREE.PlaneGeometry(10, 10),
        new THREE.ShadowMaterial({ color: 0x010712, opacity: 0.55 })
      );
      shadowGround.rotation.x = -Math.PI / 2;
      shadowGround.position.y = -0.01;
      shadowGround.receiveShadow = true;
      rig.add(shadowGround);

      // Subtle architectural studio turntable ring
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(2.35, 2.38, 96),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -0.005;
      rig.add(ring);

      stage.classList.add('is-ready');
      render();
    }, undefined, (err) => {
      console.warn('CarFolio hero 3D model could not be loaded.', err);
      stage.classList.add('has-error');
    });

    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && model && !frame) render();
    }, { threshold: 0.01 }).observe(stage);

    function render() {
      if (!model || !visible) { frame = 0; return; }
      frame = requestAnimationFrame(render);
      const t = performance.now() * 0.00014;
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;
      rig.rotation.y = -0.55 + t + pointer.x * 0.22;
      camera.position.y = 1.35 - pointer.y * 0.16;
      camera.lookAt(0, -0.1, 0);
      renderer.render(scene, camera);
    }
  } catch (err) {
    console.warn('CarFolio hero 3D disabled (WebGL unavailable).', err);
    stage.classList.add('has-error');
  }
}
