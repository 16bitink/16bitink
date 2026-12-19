// Writes the captions (YouTube subtitles) of #12's ~4.5-minute cut from its word timings (cut5/words.ts):
//   node dev/promo/orcahunt/cut5/saveSrt.mjs   -> promo/longform/12 - everything an orca hunts (4.5 min cut).srt
import { saveSrt } from '../../saveSrt.mjs';

await saveSrt('orcahunt/cut5', '12 - everything an orca hunts (4.5 min cut).srt');
