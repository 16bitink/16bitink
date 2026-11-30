/// <reference types="vite/client" />
import ch1 from '../art/img/chapter-1.webp?url';
import ch2 from '../art/img/chapter-2.webp?url';
import ch3 from '../art/img/chapter-3.webp?url';
import ch4 from '../art/img/chapter-4.webp?url';
import ch5 from '../art/img/chapter-5.webp?url';

/** The painting of each chapter (src/art/img/chapter-N.webp), shown behind the chapter map's heading. */
export const CHAPTER_ART: readonly string[] = [ch1, ch2, ch3, ch4, ch5];
