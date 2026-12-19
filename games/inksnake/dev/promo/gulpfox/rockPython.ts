import { PYTHON_ART } from '../../../src/art/chapters/jungleRivalsPython';
import { type Hsl, recoloured } from '../../../src/art/snakes/recolour';
import type { SnakeArt } from '../../../src/art/types';
import { ROCK } from '../powerline/rockArt';

/**
 * The African rock python from above, for the body strip and the wide
 * shot's head: the game's rock python (chapters/jungleRivalsPython.ts)
 * repainted through recolour.ts, its brushwork kept. Africa's rock python
 * is duskier than India's: the pale buff ground goes olive-tan, and the
 * brown blotches go dark chocolate with near-black edges, so they read
 * as the ragged dark saddles of Python sebae.
 */
function african(c: Hsl): Hsl | null {
  // The pen's navy and the greys: left alone.
  if (c.s < 0.1 || (c.h > 200 && c.h < 270)) return null;
  if (c.h < 15 || c.h > 70) return null;
  // Dark blotches and their rims: deeper and a touch cooler.
  if (c.l < 0.42) return { h: c.h - 2, s: c.s * 0.85, l: c.l * 0.72 };
  // The ground: olive-tan, less sun-bleached.
  return { h: c.h + 6, s: c.s * 0.62, l: c.l * 0.86 };
}

export const ROCK_PYTHON_ART: SnakeArt = recoloured(PYTHON_ART, african, { base: ROCK.tan, mark: ROCK.brown, belly: ROCK.belly });
