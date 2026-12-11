/** Small DOM helpers (no framework). Text is always set with textContent, never as HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '', kids: readonly Node[] = []): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  for (const k of kids) e.appendChild(k);
  return e;
}

export function button(cls: string, text: string, onClick: () => void): HTMLButtonElement {
  const b = h('button', `is-btn ${cls}`.trim(), text);
  b.type = 'button';
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    onClick();
  });
  return b;
}

/** A full-screen panel inside the UI root; returns a remover. */
export function overlay(root: HTMLElement, cls: string, kids: readonly Node[]): () => void {
  const o = h('div', `is-overlay ${cls}`, '', [h('div', 'is-card', '', kids)]);
  root.appendChild(o);
  return () => o.remove();
}
