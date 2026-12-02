// Loads every Pikachu's story file (content/pikachus/<slug>.md) at build time.
export type Pikachu = {
  slug: string;
  name: string;
  dateBought?: string;
  placeAcquired?: string;
  buyer?: string; // set only when someone other than the owner bought it
  lat?: number;
  lng?: number;
  story: string[]; // paragraphs
  heightCm?: number; // real height of the item, from `height:` in the story file
  hasModel: boolean;
  hasVideo: boolean; // a Story Video exists at /videos/<slug>.mp4
};

const files = import.meta.glob('../content/pikachus/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function parse(path: string, raw: string): Pikachu {
  const slug = path.split('/').pop()!.replace(/\.md$/, '');
  const match = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const meta: Record<string, string> = {};
  for (const line of (match?.[1] ?? '').split('\n')) {
    if (line.trimStart().startsWith('#')) continue;
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  const num = (v?: string) => (v && !Number.isNaN(Number(v)) ? Number(v) : undefined);
  return {
    slug,
    name: meta.name || slug,
    dateBought: meta.dateBought || undefined,
    placeAcquired: meta.placeAcquired || undefined,
    buyer: meta.BoughtBy && !/^(myself|me)$/i.test(meta.BoughtBy) ? meta.BoughtBy : undefined,
    lat: num(meta.lat),
    lng: num(meta.lng),
    story: (match?.[2] ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
    heightCm: num(meta.height),
    hasModel: __MODELS__.includes(slug),
    hasVideo: __VIDEOS__.includes(slug),
  };
}

// Dated Pikachus first, oldest to newest; the rest by name.
export const pikachus: Pikachu[] = Object.entries(files)
  .map(([path, raw]) => parse(path, raw))
  .sort(
    (a, b) =>
      (a.dateBought ?? '9999').localeCompare(b.dateBought ?? '9999') ||
      a.name.localeCompare(b.name),
  );

export function formatDate(iso: string): string {
  const d = new Date(iso + 'T00:00:00');
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

// Pikachus without a height are assumed to be a typical keychain plush.
const DEFAULT_HEIGHT_CM = 12;
const tallestCm = Math.max(...pikachus.map((p) => p.heightCm ?? DEFAULT_HEIGHT_CM));

// How tall a Pikachu stands relative to the tallest one in the Collection (which fills its shelf space).
export const sizeScale = (p: Pikachu): number => (p.heightCm ?? DEFAULT_HEIGHT_CM) / tallestCm;
