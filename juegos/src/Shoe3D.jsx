import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const SIDE = Math.PI / 2; // de perfil

/** Zapatilla en 3D: se balancea, salta con cada acierto y da vueltas con el rayo. */
export default function Shoe3D({ model, color, hits, boost, flip = false }) {
  const box = useRef(null);
  const live = useRef({ hits, boost });
  live.current = { hits, boost };
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      setFailed(true); // sin 3D en este móvil: se enseña la foto
      return undefined;
    }
    const el = box.current;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = environment.texture;
    const rim = new THREE.DirectionalLight(color, 4); // luz de contra del color del artista
    rim.position.set(-3, 2, -3);
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(2, 3, 4);
    scene.add(rim, key);

    const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
    const shoe = new THREE.Group();
    scene.add(shoe);
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // que la zapatilla (1 de largo) quepa a lo ancho y a lo alto
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      camera.position.set(0, 0.28, Math.max(0.68 / (tan * camera.aspect), 0.48 / tan));
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();

    let dead = false;
    let frame;
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.load(`./models/${model}.glb`, (gltf) => {
      if (dead) return;
      const size = new THREE.Box3().setFromObject(gltf.scene, true).getSize(new THREE.Vector3());
      gltf.scene.scale.setScalar(1 / Math.max(size.x, size.z));
      const centre = new THREE.Box3().setFromObject(gltf.scene, true).getCenter(new THREE.Vector3());
      gltf.scene.position.sub(centre);
      shoe.add(gltf.scene);
      el.classList.add('loaded');
    }, undefined, () => !dead && setFailed(true));

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let last = performance.now();
    let seen = live.current.hits;
    let jump = 0;
    let spin = 0;
    const draw = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (live.current.hits !== seen) {
        if (live.current.hits > seen) jump = 1;
        seen = live.current.hits;
      }
      jump = Math.max(0, jump - dt * 4);
      spin = live.current.boost ? spin + dt * 5 : 0;
      const t = now / 1000;
      const turn = flip ? -1 : 1;
      shoe.rotation.set(0, turn * (SIDE + (still ? -0.3 : Math.sin(t * 0.8) * 0.4 - 0.2) + spin), still ? 0 : -jump * 0.12);
      shoe.position.y = still ? 0 : Math.sin(t * 1.6) * 0.025 + jump * 0.07;
      shoe.scale.setScalar(1 + jump * 0.1);
      renderer.render(scene, camera);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      dead = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      scene.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [o.material].flat().filter(Boolean)) {
          Object.values(m).forEach((v) => v?.isTexture && v.dispose());
          m.dispose();
        }
      });
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [model, color, flip]);

  if (failed) return <img className={flip ? 'flip' : ''} src={`./artistas/${model}.png`} alt="" />;
  return <div className="shoe3d" ref={box} />;
}
