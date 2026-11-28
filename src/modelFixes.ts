// Per-model corrections for models the generator delivered tilted: [x, y, z] rotation in radians,
// applied after the model has been turned to face the viewer.
export const modelFixes: Record<string, [number, number, number]> = {
  skytree: [0.6, 0, 0],
};
