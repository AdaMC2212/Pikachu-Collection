import { useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Environment, Lightformer } from '@react-three/drei';
import type { Pikachu } from '../content';
import { focusSpot, makeLayout } from '../layout';
import { Cabinet } from './Cabinet';
import { CameraRig, type View } from './CameraRig';
import { Globe } from './Globe';
import { PikachuModel } from './PikachuModel';

type Props = { pikachus: Pikachu[]; view: View; onSelect: (slug: string) => void };

// Dark veil between the cabinet and a Pikachu that has been taken off the shelf.
function Curtain({ on }: { on: boolean }) {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((_, dt) => {
    if (mat.current) mat.current.opacity = THREE.MathUtils.lerp(mat.current.opacity, on ? 0.86 : 0, 1 - Math.exp(-dt * 5));
  });
  return (
    <mesh position={[0, 5, 3.5]}>
      <planeGeometry args={[90, 50]} />
      <meshBasicMaterial ref={mat} color="#17110c" transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

// A light that travels with the camera, so a Pikachu is lit from whichever side it is viewed.
function Headlight() {
  const light = useRef<THREE.DirectionalLight>(null);
  useFrame(({ camera }) => {
    const l = light.current;
    if (!l) return;
    l.position.copy(camera.position).add(new THREE.Vector3(0, 2, 0));
    camera.getWorldDirection(l.target.position).multiplyScalar(10).add(camera.position);
    l.target.updateMatrixWorld();
  });
  return <directionalLight ref={light} intensity={1.6} />;
}

function Contents({ pikachus, view, onSelect }: Props) {
  const portrait = useThree((s) => s.size.width / s.size.height < 0.9);
  const layout = useMemo(() => makeLayout(pikachus.length, portrait), [pikachus.length, portrait]);
  const focus = useMemo(() => focusSpot(layout), [layout]);
  const map = view.kind === 'map';
  return (
    <>
      <color attach="background" args={['#17110c']} />
      <ambientLight intensity={0.5} />
      <Headlight />
      {/* studio lighting built in code, so nothing is downloaded */}
      <Environment resolution={128} environmentIntensity={0.5}>
        <Lightformer form="rect" intensity={2.2} position={[0, 4, 6]} scale={[10, 5, 1]} color="#fff4e0" />
        <Lightformer form="rect" intensity={1} position={[-6, 2, 2]} rotation-y={Math.PI / 2} scale={[6, 4, 1]} color="#ffe2b8" />
        <Lightformer form="rect" intensity={1} position={[6, 2, 2]} rotation-y={-Math.PI / 2} scale={[6, 4, 1]} color="#dfe9ff" />
      </Environment>
      <group visible={!map}>
        <Cabinet layout={layout} pikachus={pikachus} />
        <Curtain on={view.kind === 'pikachu'} />
        {pikachus.map((p, i) => (
          <PikachuModel
            key={p.slug}
            pikachu={p}
            slot={layout.slots[i]}
            focus={focus}
            selected={view.kind === 'pikachu' && view.slug === p.slug}
            onSelect={() => !map && onSelect(p.slug)}
          />
        ))}
      </group>
      {map && <Globe pikachus={pikachus} onSelect={onSelect} />}
      <CameraRig view={view} layout={layout} />
    </>
  );
}

export function Scene(props: Props) {
  return (
    <Canvas flat dpr={[1, 2]} camera={{ fov: 35, near: 0.1, far: 120, position: [0, 2.5, 12] }}>
      <Contents {...props} />
    </Canvas>
  );
}
