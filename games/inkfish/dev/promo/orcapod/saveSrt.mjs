// Writes the thirteenth long-form video's captions (YouTube subtitles) from its word timings:
//   node dev/promo/orcapod/saveSrt.mjs   -> promo/longform/13 - your life as every rank in an orca pod.srt
import { saveSrt } from '../saveSrt.mjs';

await saveSrt('orcapod', '13 - your life as every rank in an orca pod.srt');
