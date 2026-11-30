/**
 * "How the pen-and-ink look is drawn in code": a technical write-up for developers, the page
 * other sites can link to. Every number and excerpt comes from games/inkfish and games/inksnake;
 * a separate fact-check reads the code again before each update. Excerpts are quoted exactly.
 * Only InkFish and InkSnake are described as drawn in code with no image files: other games
 * load image files, and the page says so.
 */

export interface Figure {
  /** Under /public. */
  readonly src: string;
  readonly alt: string;
  readonly caption: string;
  readonly width: number;
  readonly height: number;
}

export interface CodeExcerpt {
  /** Where it lives, e.g. "games/inkfish/src/art/pen.ts". */
  readonly file: string;
  /** Quoted exactly from the file. */
  readonly code: string;
}

export interface DrawnSection {
  readonly id: string;
  readonly heading: string;
  /** The first paragraph answers the heading by itself. */
  readonly paragraphs: readonly string[];
  readonly figures?: readonly Figure[];
  readonly code?: CodeExcerpt;
  /** Paragraphs after the figures and code. */
  readonly after?: readonly string[];
}

export interface HowItsDrawnPage {
  readonly heading: string;
  readonly description: string;
  /** The opening: answers the question by itself, short enough to be quoted whole. */
  readonly answer: string;
  readonly sections: readonly DrawnSection[];
  readonly faq: readonly { readonly q: string; readonly a: string }[];
  readonly sources: readonly { readonly label: string; readonly url: string }[];
  readonly author: string;
  /** YYYY-MM-DD. */
  readonly published: string;
  /** YYYY-MM-DD: bump it whenever the facts are checked again or the page changes. */
  readonly updated: string;
}

/** The games this page describes, linked from it. */
export const DRAWN_GAMES = ['inkfish', 'inksnake'] as const;

export const HOW_ITS_DRAWN: HowItsDrawnPage = {
  heading: 'How our pen-and-ink games are drawn in code, with no image files',
  description:
    'InkFish and InkSnake ship without a single image file. How a seeded wobble, hatching, an off-register wash and three redraws make code look like pen on paper, in Phaser 4.',
  answer:
    'InkFish and InkSnake ship without a single image file. Every fish, snake and pebble is drawn by code onto a canvas while the game loads: a seeded random wobble makes each line look like pen on paper, hatching and an off-register wash do the shading, and three redraws with different seeds make the lines shimmer.',
  sections: [
    {
      id: 'what',
      heading: 'What “drawn in code” means here',
      paragraphs: [
        'It means the games contain no pictures. The browser build of InkSnake is an HTML page, its JavaScript and four font files: about 1 MB zipped. InkFish’s is about 0.8 MB. Even the sound is made in the browser, with oscillators and filtered noise from the Web Audio API.',
        'The drawing is done with the browser’s Canvas 2D API, on canvases nobody sees, while the game loads or before a level starts. Each finished drawing is handed to Phaser 4, the game engine, as a texture. Nearly all of it is drawn while the game loads or before a level; in InkFish a few things, like a fish that turns up mid-level, glows and birds, are drawn the first time they’re needed. After that the game moves textures around like any other sprite game.',
      ],
    },
    {
      id: 'pen',
      heading: 'How a line becomes a pen line',
      paragraphs: [
        'Every line goes through a small Pen class that nudges each point by a seeded random amount and varies the width along the stroke. In InkFish the width follows width × (0.6 + 0.55 × sin πt), so a line starts thin, swells in the middle and thins out at the end, with about 12% of noise on top. The points are joined as short curves, each with its middle nudged a little.',
        'Then the pen goes over the line a second time. The second pass is jittered again, at 45% of the width and 22% of the opacity, so it shows only where it drifts off the first one, the way a pen that went over a line twice leaves a faint second edge.',
      ],
      code: {
        file: 'games/inkfish/src/art/pen.ts',
        code: `stroke(points: readonly Pt[], width: number, color = INK, alpha = 1, retrace = true): void {
  if (points.length < 2) return;
  const pts = points.map((p) => ({ x: p.x + this.jitter(), y: p.y + this.jitter() }));
  this.trace(pts, width, color, alpha);
  if (!retrace) return;
  const ghost = pts.map((p) => ({ x: p.x + this.jitter(0.6), y: p.y + this.jitter(0.6) }));
  this.trace(ghost, width * 0.45, color, alpha * 0.22);
}`,
      },
      figures: [
        {
          src: '/how-its-drawn/perch-close-up.webp',
          alt: 'A close-up of a perch drawn by the InkFish code: a dark outline that thickens and thins, hatched stripes, scale arcs and a pale wash',
          caption: 'A perch from InkFish, enlarged six times. The outline swells and thins, and the wash stops just short of the line at the top.',
          width: 660,
          height: 480,
        },
      ],
      after: [
        'InkSnake’s pen started as a copy of InkFish’s and was rewritten. It smooths the points into a Catmull-Rom curve, resampled about every 1.5 px, and lets the line drift sideways along two slow sine waves, about 70 and 31 px long, while the width swells and shrinks by about 16%. On closed shapes the line is heavier on the side away from the light, which comes from the upper left. The whole line is filled as one shape, so a see-through line never darkens where it crosses itself.',
      ],
    },
    {
      id: 'shading',
      heading: 'Where the shading comes from',
      paragraphs: [
        'Shading is hatching: rows of thin pen lines clipped to a shape. On InkFish’s fish they follow the body from back to belly; on its rocks, jellies and props they are straight, with their spacing varied by up to 20% so they never look ruled. InkSnake starts and stops each hatch line a little inside the edge and varies its length. Fish that hunt you get more of those lines and a second layer of arcs running across them, so a predator reads as darker at a glance.',
        'Colour is a watercolour wash. The shape is first filled with paper colour, then the wash colour is painted inside the same shape shifted 1.5 px right and 1 px down, like a print slightly off register. That leaves a sliver of bare paper along one edge, which helps it read as paint rather than fill.',
      ],
      code: {
        file: 'games/inkfish/src/art/fishArt.ts',
        code: `pen.fill(body, PAPER_FILL, 1);
pen.clipped(body, () => {
  ctx.translate(1.5, 1);
  pen.fill(body, a.wash, heavy ? 0.38 : 0.22);
  ctx.translate(-1.5, -1);
});`,
      },
      figures: [
        {
          src: '/how-its-drawn/pike-prey-and-hunter.webp',
          alt: 'Two pike side by side: a pale one with light hatching, and a darker one covered in crossing lines',
          caption: 'The same pike drawn as prey (left) and as a hunter (right): a stronger, slightly red wash, more contour lines and a layer of arcs across them.',
          width: 1024,
          height: 190,
        },
      ],
      after: [
        'Mottling is stipple: dots scattered inside a shape, denser where a density function says so. The paper itself in InkFish is one 512 × 512 tile with 1,800 specks and 140 faint fibres on it, drawn from a fixed seed, so every visit gets the same paper.',
      ],
    },
    {
      id: 'boil',
      heading: 'How the line boil works',
      paragraphs: [
        'In animation drawn on paper, every frame is traced again, so the lines shimmer even when nothing moves. That shimmer is called line boil. Here every drawing is made three times with three different seeds, and the game flips between the three: 8 times a second in InkFish, 7 in InkSnake. Same shape, same code, slightly different wobble.',
      ],
      code: {
        file: 'games/inkfish/src/art/textures.ts',
        code: `for (let f = 0; f < BOIL_FRAMES; f++) {
  const seed = 101 + f * 977;
  const R = ART_RES;
  job(boilKey('hook', f), 48 * R, 76 * R, (ctx) => drawHook(ctx, seed));`,
      },
      figures: [
        {
          src: '/how-its-drawn/perch-line-boil.png',
          alt: 'An animated perch whose outline and hatching shimmer slightly from frame to frame',
          caption: 'The three frames of a perch, played at 8 frames a second as in the game.',
          width: 400,
          height: 300,
        },
        {
          src: '/how-its-drawn/perch-three-frames.webp',
          alt: 'Three nearly identical drawings of a perch side by side',
          caption: 'The same three frames side by side, drawn with seeds 101, 1078 and 2055. Look at the fin tips and the stripes.',
          width: 1536,
          height: 300,
        },
      ],
      after: [
        'Because the randomness is seeded, the three frames come out the same on every device and every visit. In InkSnake the heads, tongues, animals and bosses boil. The snake’s body and the ground are painted once and stay still.',
      ],
    },
    {
      id: 'snake',
      heading: 'How InkSnake draws a snake that bends anywhere',
      paragraphs: [
        'The snake’s body is the one thing redrawn every frame. Its skin is painted once as a short strip (for the corn snake, one tile of pattern 120 board pixels long) and laid along a ribbon of up to 680 quads (a Phaser Mesh2D) that is rebuilt every frame from the path the head has taken. The texture coordinate is the distance along the body modulo the tile length, so the pattern flows along the curve without stretching.',
        'The strip is painted a quarter longer than one tile, so the pattern carries on across the join and the repeat can’t be seen.',
      ],
      figures: [
        {
          src: '/how-its-drawn/corn-snake-strip.webp',
          alt: 'A straight strip of orange corn snake skin with red blotches, repeated three times end to end',
          caption: 'The corn snake’s strip, laid three times end to end, the way the game repeats it. The joins are at a third and two thirds of the way along.',
          width: 1504,
          height: 160,
        },
      ],
      code: {
        file: 'games/inksnake/src/scenes/game/snakeView.ts',
        code: `const widths = along.map((d) => base * taper(d / total) + this.lumpAt(d, base));
…
const u0 = ((along[i]! / k) % period) / texW;
const u1 = u0 + (along[i + 1]! - along[i]!) / k / texW;`,
      },
      after: [
        'The width does the rest. The body is full width for the first 62% of its length, then narrows smoothly to 12% at the tip, so there is no separate tail drawing. Each meal is a lump at a position along the body: it adds a smooth cos² bump to the width there, and as the lump’s position moves back, the swelling slides down the snake. The head is a separate drawing turned to follow the neck, and the tongue flicks out for about a third of a second every couple of seconds, at a slightly random beat.',
      ],
    },
    {
      id: 'places',
      heading: 'How the places are painted',
      paragraphs: [
        'Each InkSnake level’s ground is painted once, when the level starts, into a single 1920 × 1080 canvas: the 960 × 540 board at twice the resolution, seeded by the level’s id so a level always looks the same. Washes there pool into a darker rim, the way wet paint dries at its edge.',
        'Anything the snake slides under, like a bush, goes on a second, transparent layer drawn above the snake. Every place also has its own wall round the edge (a fence on the farm, a coral crest on the reef), painted into two small textures.',
      ],
      figures: [
        {
          src: '/how-its-drawn/inksnake-farm.webp',
          alt: 'A corn snake on a grassy farm with a water trough, a mouse and a stone, all in pen and wash',
          caption: 'The farm in InkSnake’s first chapter: the ground is one painted layer, the snake and the mouse move on top.',
          width: 1280,
          height: 720,
        },
      ],
    },
    {
      id: 'cost',
      heading: 'What drawing in code costs',
      paragraphs: [
        'The cost is time at load, and memory. A full fish takes real work to draw, and InkFish has dozens of species, each in three frames and two looks. So at boot InkFish draws in small slices between frames, so the page doesn’t freeze, draws a level’s fish only when that level needs them, and packs the results into 2048 px atlas pages, so older phones switch textures less.',
        'InkFish also keeps what it has drawn in IndexedDB as PNG images, tied to the build, so a second visit decodes instead of drawing, and a new release starts fresh. InkSnake keeps nothing between visits. It shares a couple of scratch canvases between drawings instead of making a board-sized one for each, and empties them afterwards, because iOS Safari frees canvas memory late.',
      ],
    },
    {
      id: 'why',
      heading: 'What drawing in code gives you',
      paragraphs: [
        'Small games and one look. InkSnake’s whole browser build is about 1 MB zipped, and every animal in it comes out of the same pen, the same hatching and the same wash. A new snake is a new set of shapes and a pattern tile, not a new set of pictures.',
        'It also gives the art things a single drawing can’t do: a predator version of every fish from the same code, a boil on every drawing for free, and a snake that bends anywhere because its skin is a strip, not a picture.',
      ],
    },
    {
      id: 'which',
      heading: 'Which of our games are drawn this way',
      paragraphs: [
        'This page is about InkFish and InkSnake, the two games it was checked against. InkCrab, InkGecko and InkMine also draw their art in code; InkMine’s story is read by a recorded voice. Not all of our games work like this: InkBrick and InkCell load image files for their backgrounds, characters, bricks or creatures, and InkHeroes and InkTanks are pixel art in image files.',
      ],
    },
  ],
  faq: [
    {
      q: 'Is any of the art hand-drawn?',
      a: 'No. In InkFish and InkSnake every line comes from code. Nothing was drawn on paper or scanned; the pen-and-ink look is an imitation, done with a seeded wobble, hatching and washes.',
    },
    {
      q: 'Is the art drawn again every frame?',
      a: 'No. Each drawing is made once and kept as a texture, nearly always while the game loads or before a level. What changes every frame is only a shape: the ribbon of the snake’s body in InkSnake, or a bending fish in InkFish. The pen drawing on it was made once.',
    },
    {
      q: 'What is it built with?',
      a: 'Phaser 4 runs the games. The drawing itself uses the browser’s own Canvas 2D API, and the sound uses the Web Audio API. There are no drawing libraries.',
    },
    {
      q: 'Did you use AI?',
      a: 'The ink look in these games is drawn by code, not by an image generator. I do use AI help when writing the code.',
    },
    {
      q: 'Can I play them?',
      a: 'Yes, in the browser. The first 10 levels of InkFish and of InkSnake are free with no sign-up, and there are no ads.',
    },
  ],
  sources: [
    { label: 'MDN: Canvas API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API' },
    { label: 'MDN: Web Audio API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API' },
    { label: 'MDN: IndexedDB API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API' },
    { label: 'Wikipedia: Catmull–Rom spline', url: 'https://en.wikipedia.org/wiki/Cubic_Hermite_spline#Catmull%E2%80%93Rom_spline' },
    { label: 'Phaser, the game framework', url: 'https://phaser.io/' },
  ],
  author: 'Hayk',
  published: '2026-11-30',
  updated: '2026-11-30',
};
