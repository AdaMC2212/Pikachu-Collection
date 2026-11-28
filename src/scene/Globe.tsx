import { useMemo } from 'react';
import * as THREE from 'three';
import { feature } from 'topojson-client';
import land from 'world-atlas/land-110m.json';
import type { Pikachu } from '../content';

export function latLngToVec3(lat: number, lng: number, r = 1): [number, number, number] {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lng + 180);
  return [-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta)];
}

// Stylised earth drawn from bundled Natural Earth land outlines (public domain); no map service involved.
function earthTexture(): THREE.CanvasTexture {
  const W = 2048, H = 1024;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#2f6163';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#d9c489';
  const geo = feature(land as any, (land as any).objects.land) as any;
  const polys: number[][][][] = [];
  for (const f of geo.features ?? [geo]) {
    const gm = f.geometry;
    if (gm.type === 'Polygon') polys.push(gm.coordinates);
    else if (gm.type === 'MultiPolygon') polys.push(...gm.coordinates);
  }
  for (const poly of polys) {
    g.beginPath();
    for (const ring of poly) {
      ring.forEach(([lng, lat], i) => {
        const x = ((lng + 180) / 360) * W, y = ((90 - lat) / 180) * H;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      });
      g.closePath();
    }
    g.fill('evenodd');
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

type Pin = { pikachu: Pikachu; lat: number; lng: number };

// Pikachus from the same place are fanned out in a small ring so each pin can be tapped.
function spread(list: Pikachu[]): Pin[] {
  const groups = new Map<string, Pikachu[]>();
  for (const p of list) {
    if (p.lat === undefined || p.lng === undefined) continue;
    const key = `${p.lat.toFixed(1)},${p.lng.toFixed(1)}`;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  const pins: Pin[] = [];
  for (const g of groups.values()) {
    g.forEach((p, i) => {
      const a = (i / g.length) * Math.PI * 2;
      const r = g.length > 1 ? 1.6 : 0;
      pins.push({ pikachu: p, lat: p.lat! + Math.sin(a) * r, lng: p.lng! + Math.cos(a) * r });
    });
  }
  return pins;
}

export function Globe({ pikachus, onSelect }: { pikachus: Pikachu[]; onSelect: (slug: string) => void }) {
  const map = useMemo(earthTexture, []);
  const pins = useMemo(() => spread(pikachus), [pikachus]);
  return (
    <group>
      <mesh>
        <sphereGeometry args={[1, 64, 48]} />
        <meshStandardMaterial map={map} roughness={0.85} />
      </mesh>
      {pins.map(({ pikachu, lat, lng }) => (
        <mesh
          key={pikachu.slug}
          position={latLngToVec3(lat, lng, 1.015)}
          onClick={(e) => {
            if (e.delta > 6) return;
            e.stopPropagation();
            onSelect(pikachu.slug);
          }}
          onPointerOver={() => (document.body.style.cursor = 'pointer')}
          onPointerOut={() => (document.body.style.cursor = '')}
        >
          <sphereGeometry args={[0.022, 16, 12]} />
          <meshStandardMaterial color="#ffd21f" emissive="#b8860b" emissiveIntensity={0.6} />
        </mesh>
      ))}
    </group>
  );
}
