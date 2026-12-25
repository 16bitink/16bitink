/** A beat that goes on while the page is hidden: the host may look at another tab, and the friends play on. Browsers slow down a page's own timers, but not a worker's. */
export function startTicker(every: number, fn: () => void): () => void {
  try {
    const url = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${every})`], { type: 'text/javascript' }));
    const worker = new Worker(url);
    URL.revokeObjectURL(url);
    let plain: ReturnType<typeof setInterval> | undefined;
    worker.onmessage = fn;
    worker.onerror = () => {
      plain ??= setInterval(fn, every);
    };
    return () => {
      worker.terminate();
      clearInterval(plain);
    };
  } catch {
    // Workers from a text are not allowed on this page.
    const plain = setInterval(fn, every);
    return () => clearInterval(plain);
  }
}
