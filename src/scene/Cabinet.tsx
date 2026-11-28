import { useMemo } from 'react';
import * as THREE from 'three';
import type { Pikachu } from '../content';
import { BOARD, CELL_H, DEPTH, FRAME, type Layout } from '../layout';

const WOOD = '#6e4526';
const WOOD_DARK = '#4a2d18';
const FELT = '#1d3a3b';

// Brass name plaque drawn on a canvas, so no font files are fetched.
function plaqueTexture(name: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 72;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, '#e9cf8a');
  grad.addColorStop(0.5, '#c9a653');
  grad.addColorStop(1, '#a8873c');
  g.fillStyle = grad;
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = 'rgba(60,40,10,.55)';
  g.lineWidth = 4;
  g.strokeRect(5, 5, c.width - 10, c.height - 10);
  g.fillStyle = '#2b1c08';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let size = 38;
  do {
    g.font = `600 ${size}px Georgia, "Times New Roman", serif`;
    size -= 2;
  } while (g.measureText(name).width > c.width - 40 && size > 14);
  g.fillText(name, c.width / 2, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function Plaque({ name, position }: { name: string; position: [number, number, number] }) {
  const map = useMemo(() => plaqueTexture(name), [name]);
  return (
    <mesh position={position}>
      <planeGeometry args={[0.92, 0.13]} />
      <meshStandardMaterial map={map} metalness={0.5} roughness={0.45} />
    </mesh>
  );
}

export function Cabinet({ layout, pikachus }: { layout: Layout; pikachus: Pikachu[] }) {
  const { width: W, height: H, rows } = layout;
  const boards = Array.from({ length: rows + 1 }, (_, r) => r);
  return (
    <group>
      {/* felt back panel */}
      <mesh position={[0, H / 2, -DEPTH / 2 - 0.03]}>
        <boxGeometry args={[W + FRAME * 2, H, 0.06]} />
        <meshStandardMaterial color={FELT} roughness={1} />
      </mesh>
      {/* sides */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (W / 2 + FRAME / 2), H / 2, 0]}>
          <boxGeometry args={[FRAME, H, DEPTH]} />
          <meshStandardMaterial color={WOOD_DARK} roughness={0.6} />
        </mesh>
      ))}
      {/* shelf boards (the top one is the cabinet's lid), each with a light strip underneath */}
      {boards.map((r) => (
        <group key={r} position={[0, r * CELL_H + BOARD / 2, 0]}>
          <mesh>
            <boxGeometry args={[W, BOARD, DEPTH]} />
            <meshStandardMaterial color={WOOD} roughness={0.55} />
          </mesh>
          {r > 0 && (
            <>
              <mesh position={[0, -BOARD / 2 - 0.012, DEPTH / 2 - 0.12]}>
                <boxGeometry args={[W - 0.2, 0.02, 0.05]} />
                <meshBasicMaterial color="#fff3d6" toneMapped={false} />
              </mesh>
              <pointLight position={[0, -BOARD / 2 - 0.2, DEPTH / 2 - 0.1]} intensity={2.2} distance={3.2} decay={1.6} color="#ffe9c4" />
            </>
          )}
        </group>
      ))}
      {pikachus.map((p, i) => {
        const [x, y] = layout.slots[i];
        return <Plaque key={p.slug} name={p.name} position={[x, y - BOARD / 2, DEPTH / 2 + 0.003]} />;
      })}
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]}>
        <circleGeometry args={[40, 48]} />
        <meshStandardMaterial color="#1b140e" roughness={0.9} />
      </mesh>
    </group>
  );
}
