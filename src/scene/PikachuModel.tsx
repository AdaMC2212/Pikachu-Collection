import { Component, Suspense, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { Pikachu } from '../content';
import { modelFixes } from '../modelFixes';

// Every model is scaled to fit this box and stood on its feet, whatever size the generator made it.
const MAX = { w: 0.98, h: 1.1, d: 0.85 };

function Loaded({ slug }: { slug: string }) {
  const { scene } = useGLTF(`${import.meta.env.BASE_URL}models/${slug}.glb`);
  const fit = useMemo(() => {
    // Tripo models come out facing +X; turn them to face the viewer (+Z), then apply any tilt fix.
    scene.rotation.y = -Math.PI / 2;
    const holder = new THREE.Group();
    holder.rotation.fromArray(modelFixes[slug] ?? [0, 0, 0]);
    holder.add(scene);
    holder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(holder, true); // precise: measure real vertices, not the tilted box
    const size = box.getSize(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    const s = Math.min(MAX.w / size.x, MAX.h / size.y, MAX.d / size.z);
    return { holder, s, pos: [-c.x * s, -box.min.y * s, -c.z * s] as [number, number, number] };
  }, [scene, slug]);
  return (
    <group position={fit.pos} scale={fit.s}>
      <primitive object={fit.holder} />
    </group>
  );
}

// Shown while a model loads, fails, or has not been generated yet.
function Placeholder() {
  return (
    <mesh position={[0, 0.42, 0]}>
      <capsuleGeometry args={[0.26, 0.3, 6, 16]} />
      <meshStandardMaterial color="#d8c27a" roughness={0.9} transparent opacity={0.45} />
    </mesh>
  );
}

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

type Props = {
  pikachu: Pikachu;
  slot: [number, number, number];
  focus: [number, number, number];
  selected: boolean;
  onSelect: () => void;
};

export function PikachuModel({ pikachu, slot, focus, selected, onSelect }: Props) {
  const ref = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  const target = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    target.fromArray(selected ? focus : slot);
    const k = 1 - Math.exp(-dt * 6);
    g.position.lerp(target, k);
    const s = hover && !selected ? 1.06 : 1;
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, s, k));
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return; // that was a drag, not a tap
    e.stopPropagation();
    onSelect();
  };

  return (
    <group
      ref={ref}
      position={slot}
      onClick={click}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHover(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHover(false);
        document.body.style.cursor = '';
      }}
    >
      {pikachu.hasModel ? (
        <Boundary fallback={<Placeholder />}>
          <Suspense fallback={<Placeholder />}>
            <Loaded slug={pikachu.slug} />
          </Suspense>
        </Boundary>
      ) : (
        <Placeholder />
      )}
      {/* soft contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <circleGeometry args={[0.42, 24]} />
        <meshBasicMaterial color="#000" transparent opacity={0.22} depthWrite={false} />
      </mesh>
    </group>
  );
}
