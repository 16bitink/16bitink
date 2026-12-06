/** Numbers in words, British English ("three hundred and forty-two"), 0 to 1,000 (the pilot's range). */
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function underHundred(n: number): string {
  if (n < 20) return ONES[n]!;
  const t = TENS[Math.floor(n / 10)]!;
  return n % 10 === 0 ? t : `${t}-${ONES[n % 10]}`;
}

export function numberWords(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 1000) throw new Error(`numberWords: ${n} is out of range`);
  if (n === 1000) return 'one thousand';
  if (n < 100) return underHundred(n);
  const h = `${ONES[Math.floor(n / 100)]} hundred`;
  return n % 100 === 0 ? h : `${h} and ${underHundred(n % 100)}`;
}

/** The word tiles a number is written with: "forty-two" stays one tile. */
export function wordTiles(n: number): string[] {
  return numberWords(n).split(' ');
}

/** Tiles back to a number, or -1 when they don't spell one. */
export function tilesToNumber(tiles: readonly string[]): number {
  const text = tiles.join(' ');
  for (let n = 0; n <= 1000; n++) if (numberWords(n) === text) return n;
  return -1;
}

/** Every tile a number in 0..max can use, for the word builder's tray. */
export function allTiles(): string[] {
  return [...ONES.slice(1), ...TENS.slice(2), 'hundred', 'and', 'thousand'];
}
