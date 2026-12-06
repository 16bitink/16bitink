/// <reference types="vite/client" />

/**
 * Generated art by name (otto-idle, resident-pearl, bg-coral-reef, bld-school-gate…),
 * from src/art/img/ and its manifest.json, written by the art agent. Until a file
 * lands, `artNode` returns a clearly temporary placeholder (a dashed card with the
 * name), so swapping in the real art needs no code change.
 */
const FILES = import.meta.glob('./img/*.{png,webp,jpg,jpeg}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const MANIFESTS = import.meta.glob('./img/manifest.json', { eager: true, import: 'default' }) as Record<string, unknown>;

const byFile = new Map(Object.entries(FILES).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1), url]));

/** name → file name, from whichever shape the manifest has: {name: file}, {name: {file}}, [{name, file}] or {images: …}. */
function readManifest(m: unknown): Map<string, string> {
  const out = new Map<string, string>();
  const add = (name: unknown, v: unknown): void => {
    if (typeof name !== 'string') return;
    if (typeof v === 'string') out.set(name, v);
    else if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>;
      const f = o.file ?? o.path ?? o.src;
      if (typeof f === 'string') out.set(name, f);
    }
  };
  if (Array.isArray(m)) for (const e of m) add((e as Record<string, unknown>)?.name ?? (e as Record<string, unknown>)?.id, e);
  else if (m && typeof m === 'object') {
    const o = m as Record<string, unknown>;
    const inner = o.images ?? o.assets ?? o.art ?? o.files;
    if (inner) return readManifest(inner);
    for (const [k, v] of Object.entries(o)) add(k, v);
  }
  return out;
}

const NAMES = readManifest(Object.values(MANIFESTS)[0]);

/** The URL of a named picture, or null while it doesn't exist yet. */
export function artUrl(name: string): string | null {
  const file = NAMES.get(name);
  const base = (f: string): string => f.slice(f.lastIndexOf('/') + 1);
  if (file && byFile.has(base(file))) return byFile.get(base(file))!;
  for (const ext of ['webp', 'png', 'jpg']) if (byFile.has(`${name}.${ext}`)) return byFile.get(`${name}.${ext}`)!;
  return null;
}

/** Every named picture whose name starts with `prefix` (e.g. the decorations, 'deco-'). */
export function artNames(prefix: string): string[] {
  const names = new Set<string>([...NAMES.keys()]);
  for (const f of byFile.keys()) names.add(f.replace(/\.(png|webp|jpe?g)$/, ''));
  return [...names].filter((n) => n.startsWith(prefix) && artUrl(n) !== null).sort();
}

/** An <img> of the art, or a temporary placeholder card showing its name. */
export function artNode(name: string, className = ''): HTMLElement {
  const url = artUrl(name);
  if (url) {
    const img = document.createElement('img');
    img.src = url;
    img.alt = '';
    img.draggable = false;
    img.className = `art ${className}`;
    return img;
  }
  const ph = document.createElement('div');
  ph.className = `art placeholder ${className}`;
  ph.dataset.art = name; // shown by CSS (::after), so it is not player text
  return ph;
}
