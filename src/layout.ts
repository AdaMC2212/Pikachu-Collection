// Geometry of the cabinet: where each Pikachu stands and how big the cabinet is.
export const CELL_W = 1.3;
export const CELL_H = 1.55;
export const DEPTH = 1.1;
export const BOARD = 0.16; // shelf board thickness
export const FRAME = 0.14; // side/top frame thickness

export type Layout = {
  cols: number;
  rows: number;
  width: number;
  height: number;
  slots: [number, number, number][]; // where each Pikachu's feet go
};

export function makeLayout(count: number, portrait: boolean): Layout {
  const cols = portrait ? 3 : 5;
  const rows = Math.ceil(count / cols);
  const slots: [number, number, number][] = [];
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, count - row * cols); // a short last row is centred
    const col = i - row * cols;
    slots.push([(col - (inRow - 1) / 2) * CELL_W, (rows - 1 - row) * CELL_H + BOARD, 0]);
  }
  return { cols, rows, width: cols * CELL_W, height: rows * CELL_H + BOARD, slots };
}

// Where a selected Pikachu is brought forward to, clear of the cabinet, so it can be orbited 360°.
export const focusSpot = (layout: Layout): [number, number, number] => [0, layout.height / 2 - 0.5, 7];
