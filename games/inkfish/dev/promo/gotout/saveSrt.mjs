// Writes the fourteenth long-form video's captions (YouTube subtitles) from its word timings:
//   node dev/promo/gotout/saveSrt.mjs   -> promo/longform/14 - swallowed whole and they got back out.srt
import { saveSrt } from '../saveSrt.mjs';

await saveSrt('gotout', '14 - swallowed whole and they got back out.srt');
