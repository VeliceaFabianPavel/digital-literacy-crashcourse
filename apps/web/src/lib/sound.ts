import { getPrefs } from './prefs.ts';

let audio: AudioContext | null = null;

function tone(frequency: number, start: number, length: number): void {
  if (!audio) return;
  const gain = audio.createGain();
  const at = audio.currentTime + start;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.09, at + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.connect(audio.destination);
  const wave = audio.createOscillator();
  wave.type = 'triangle';
  wave.frequency.value = frequency;
  wave.connect(gain);
  wave.start(at);
  wave.stop(at + length);
}

/** Two short sounds: one for work that is done, one for something to look at. */
export function play(sound: 'done' | 'look'): void {
  if (!getPrefs().sound) return;
  audio ??= new AudioContext();
  if (sound === 'done') {
    tone(523, 0, 0.12);
    tone(784, 0.1, 0.2);
  } else tone(330, 0, 0.18);
}
