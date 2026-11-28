import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { CameraControls } from '@react-three/drei';
import CameraControlsImpl from 'camera-controls';
import * as THREE from 'three';
import { DEPTH, FRAME, focusSpot, type Layout } from '../layout';
import { latLngToVec3 } from './Globe';

export type View = { kind: 'cabinet' } | { kind: 'pikachu'; slug: string } | { kind: 'map' };

const { ACTION } = CameraControlsImpl;

// Drives the camera for the three views: whole cabinet, one Pikachu brought forward, globe.
export function CameraRig({ view, layout }: { view: View; layout: Layout }) {
  const ref = useRef<CameraControlsImpl>(null);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const first = useRef(true);
  const slug = view.kind === 'pikachu' ? view.slug : '';

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const animate = !first.current;
    first.current = false;
    const aspect = size.width / size.height;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

    c.mouseButtons.right = ACTION.NONE;
    c.mouseButtons.middle = ACTION.NONE;
    c.touches.one = ACTION.TOUCH_ROTATE;
    c.touches.two = ACTION.TOUCH_DOLLY;
    c.touches.three = ACTION.NONE;
    c.normalizeRotations();

    if (view.kind === 'cabinet') {
      const cy = layout.height / 2;
      const d =
        Math.max((layout.height / 2 + 0.45) / tan, (layout.width / 2 + FRAME + 0.3) / (tan * aspect)) + DEPTH / 2;
      c.minDistance = d * 0.45;
      c.maxDistance = d * 1.15;
      c.minAzimuthAngle = -0.4;
      c.maxAzimuthAngle = 0.4;
      c.minPolarAngle = Math.PI / 2 - 0.25;
      c.maxPolarAngle = Math.PI / 2 + 0.12;
      c.setFocalOffset(0, 0, 0, animate);
      c.setLookAt(0, cy, d, 0, cy, 0, animate);
    } else if (view.kind === 'pikachu') {
      const [fx, fy, fz] = focusSpot(layout);
      const portrait = aspect < 0.9;
      const d = portrait ? 4.2 : 3.4;
      c.minDistance = 0.9;
      c.maxDistance = 5.5;
      c.minAzimuthAngle = -Infinity;
      c.maxAzimuthAngle = Infinity;
      c.minPolarAngle = 0.35;
      c.maxPolarAngle = Math.PI / 2 + 0.3;
      // Keep the Pikachu clear of the story panel (bottom sheet on phones, side panel on desktop).
      const visibleH = 2 * d * tan;
      if (portrait) c.setFocalOffset(0, 0.2 * visibleH, 0, animate);
      else c.setFocalOffset(size.width > 820 ? (200 / size.width) * visibleH * aspect : 0, 0, 0, animate);
      c.setLookAt(fx, fy + 0.5, fz + d, fx, fy + 0.5, fz, animate);
    } else {
      c.minDistance = 1.35;
      c.maxDistance = 12;
      c.minAzimuthAngle = -Infinity;
      c.maxAzimuthAngle = Infinity;
      c.minPolarAngle = 0.15;
      c.maxPolarAngle = Math.PI - 0.15;
      const d = 1.3 / (tan * Math.min(1, aspect)); // whole globe in view
      const [x, y, z] = latLngToVec3(22, 122, d); // open on East and Southeast Asia
      c.setFocalOffset(0, 0, 0, false);
      c.setLookAt(x, y, z, 0, 0, 0, false);
    }
  }, [view.kind, slug, layout, size.width, size.height, camera]);

  return <CameraControls ref={ref} makeDefault smoothTime={0.35} />;
}
