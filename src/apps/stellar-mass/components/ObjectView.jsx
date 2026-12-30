/**
 * A schematic 3D view. Size follows the radius (on a log scale), colour the
 * surface temperature, and the pulse shows fusion. It is not a simulation.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { appearance } from './appearance.js';

const COUNT = 220;
const DISK_COUNT = 500;

/** Small seeded generator, so the lumpy shape is the same every time. */
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function spherePoints(count) {
  const golden = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    return new THREE.Vector3(Math.cos(golden * i) * r, y, Math.sin(golden * i) * r);
  });
}

const SPHERE = spherePoints(COUNT);

function lumpPoints() {
  const random = seeded(7);
  return SPHERE.map((p) => {
    const r = 0.45 + random() * random() * 1.1;
    return new THREE.Vector3(p.x * r * 1.35, p.y * r * 0.75, p.z * r);
  });
}

const LUMP = lumpPoints();

function Body({ look, moving }) {
  const cubes = useRef();
  const core = useRef();
  const radius = useRef(look.size);
  const lumpiness = useRef(look.irregular ? 1 : 0);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => invalidate(), [look, invalidate]);

  useFrame(({ clock }, delta) => {
    const ease = moving ? 1 - Math.exp(-4 * delta) : 1;
    radius.current += (look.size - radius.current) * ease;
    lumpiness.current += ((look.irregular ? 1 : 0) - lumpiness.current) * ease;
    const t = moving ? clock.elapsedTime : 0;
    const pulse = 1 + Math.sin(t * look.pulseSpeed) * look.pulseAmount;
    const r = radius.current * pulse;
    const cube = 0.05 + radius.current * 0.04;

    SPHERE.forEach((p, i) => {
      dummy.position.copy(p).lerp(LUMP[i], lumpiness.current).multiplyScalar(r);
      dummy.rotation.set(t * 0.5 + i, t * 0.7 + i * 0.5, 0);
      dummy.scale.setScalar(cube);
      dummy.updateMatrix();
      cubes.current.setMatrixAt(i, dummy.matrix);
    });
    cubes.current.instanceMatrix.needsUpdate = true;
    core.current.scale.setScalar(look.blackHole ? r : r * 0.95);
    core.current.visible = lumpiness.current < 0.05;
  });

  return (
    <group>
      <mesh ref={core}>
        <sphereGeometry args={[1, 48, 32]} />
        <meshBasicMaterial color={look.core} transparent opacity={look.coreOpacity} depthWrite={look.coreOpacity === 1} />
      </mesh>
      {look.blackHole && (
        // A faint rim, so that black shows against black.
        <mesh scale={look.size * 1.04}>
          <sphereGeometry args={[1, 48, 32]} />
          <meshBasicMaterial color={look.color} side={THREE.BackSide} />
        </mesh>
      )}
      <instancedMesh visible={!look.blackHole} ref={cubes} args={[undefined, undefined, COUNT]} frustumCulled={false}>
        <boxGeometry />
        <meshStandardMaterial color={look.color} emissive={look.color} emissiveIntensity={look.glow} roughness={0.7} />
      </instancedMesh>
      {look.glow > 0.4 && <pointLight color={look.color} intensity={look.glow * 3} distance={30} />}
    </group>
  );
}

function Disk({ size, moving }) {
  const points = useRef();
  const geometry = useMemo(() => {
    const random = seeded(11);
    const positions = new Float32Array(DISK_COUNT * 3);
    const colors = new Float32Array(DISK_COUNT * 3);
    const hot = new THREE.Color('#cad8ff');
    const cool = new THREE.Color('#fb6a2a');
    const color = new THREE.Color();
    for (let i = 0; i < DISK_COUNT; i += 1) {
      const u = random();
      const r = 1.5 + u * 2.5; // in units of the horizon's size on screen
      const a = random() * Math.PI * 2;
      positions.set([Math.cos(a) * r, (random() - 0.5) * 0.08, Math.sin(a) * r], i * 3);
      color.copy(hot).lerp(cool, u).toArray(colors, i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
  }, []);

  useFrame((_, delta) => {
    if (moving) points.current.rotation.y += delta * 0.8;
  });

  return (
    <group rotation={[0.3, 0, 0.1]} scale={size}>
      <points ref={points} geometry={geometry}>
        <pointsMaterial size={0.16} vertexColors />
      </points>
    </group>
  );
}

/** Dragging belongs to page scrolling on touch screens. */
const canDrag = () => window.matchMedia?.('(pointer: fine)').matches ?? true;

export default function ObjectView({ model, disk, moving }) {
  const look = useMemo(() => appearance(model), [model]);
  const [drag] = useState(canDrag);
  const [onScreen, setOnScreen] = useState(true);
  const [canvas, setCanvas] = useState(null);

  // No point drawing frames nobody can see.
  useEffect(() => {
    if (!canvas || !window.IntersectionObserver) return undefined;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [canvas]);

  return (
    <Canvas
      camera={{ position: [0, 2, 14.5], fov: 55 }}
      frameloop={moving && onScreen ? 'always' : 'demand'}
      dpr={[1, 2]}
      onCreated={({ camera, gl }) => {
        camera.lookAt(0, 0, 0);
        setCanvas(gl.domElement);
      }}
    >
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 5]} intensity={0.8} />
      <Stars radius={100} depth={50} count={800} factor={4} saturation={0} fade speed={moving ? 0.3 : 0} />
      <Body look={look} moving={moving} />
      {disk && <Disk size={look.size} moving={moving} />}
      {drag && <OrbitControls enablePan={false} enableZoom={false} autoRotate={moving} autoRotateSpeed={0.5} />}
    </Canvas>
  );
}
