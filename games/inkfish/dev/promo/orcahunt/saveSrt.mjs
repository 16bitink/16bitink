// Writes the twelfth long-form video's captions (YouTube subtitles) from its word timings:
//   node dev/promo/orcahunt/saveSrt.mjs   -> promo/longform/12 - everything an orca hunts.srt
import { saveSrt } from '../saveSrt.mjs';

await saveSrt('orcahunt', '12 - everything an orca hunts.srt');
