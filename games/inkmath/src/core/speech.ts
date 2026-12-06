/**
 * "Read to me" in the pilot: the browser's own voice (en-GB when the device has one).
 * The ElevenLabs clip player comes with Years 1-2. Never throws: no voice = silence.
 */
let voice: SpeechSynthesisVoice | null | undefined;

function pickVoice(tag: string): SpeechSynthesisVoice | null {
  const voices = typeof speechSynthesis === 'undefined' ? [] : speechSynthesis.getVoices();
  return voices.find((v) => v.lang === tag) ?? voices.find((v) => v.lang.startsWith(tag.slice(0, 2))) ?? null;
}

export function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speak(text: string, tag = 'en-GB'): void {
  if (!canSpeak() || !text) return;
  try {
    speechSynthesis.cancel();
    if (voice === undefined || voice === null) voice = pickVoice(tag);
    // Symbols read badly: say them as words.
    const spoken = text.replace(/−/g, ' minus ').replace(/\+/g, ' plus ').replace(/=/g, ' equals ').replace(/</g, ' is less than ').replace(/>/g, ' is greater than ');
    const u = new SpeechSynthesisUtterance(spoken);
    u.lang = tag;
    if (voice) u.voice = voice;
    u.rate = 0.95;
    u.pitch = 1.05;
    speechSynthesis.speak(u);
  } catch (err) {
    console.warn('[inkmath] speech failed', err);
  }
}

export function stopSpeaking(): void {
  if (canSpeak()) speechSynthesis.cancel();
}
