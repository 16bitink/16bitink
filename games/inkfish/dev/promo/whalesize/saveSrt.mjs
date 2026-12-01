// Writes the eleventh long-form video's captions (YouTube subtitles) from its word timings:
//   node dev/promo/whalesize/saveSrt.mjs   -> promo/longform/11 - whale size comparison.srt
import { saveSrt } from '../saveSrt.mjs';

await saveSrt('whalesize', '11 - whale size comparison.srt');
