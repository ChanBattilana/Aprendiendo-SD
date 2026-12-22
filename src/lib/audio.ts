// Capa 1: MP3 (Storage bucket "audio" o /public/audio). Capa 2: Web Speech en español.
const BASE = import.meta.env.VITE_SUPABASE_URL;
const slug = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const RATES = [0.75, 0.9, 1] as const;
export function getRate(): number {
  try { const r = Number(localStorage.getItem('rate')); return (RATES as readonly number[]).includes(r) ? r : 0.9; } catch { return 0.9; }
}
export function setRate(r: number) { try { localStorage.setItem('rate', String(r)); } catch { /* modo privado */ } }

const missing = new Set<string>();
const cache = new Map<string, HTMLAudioElement>();
let turn = 0; // lock: solo suena el último pedido
let playing: HTMLAudioElement | null = null;

const sources = (key: string) => [
  ...(BASE ? [`${BASE}/storage/v1/object/public/audio/${key}.mp3`] : []),
  `${import.meta.env.BASE_URL}audio/${key}.mp3`,
];

function load(url: string): HTMLAudioElement {
  let a = cache.get(url);
  if (!a) {
    a = new Audio(url);
    a.preload = 'auto';
    a.addEventListener('error', () => missing.add(url));
    cache.set(url, a);
  }
  return a;
}
export function preload(texts: string[]) {
  texts.forEach((t) => sources(slug(t)).forEach((url) => load(url)));
}
export function stop() {
  turn++;
  playing?.pause();
  playing = null;
  window.speechSynthesis?.cancel();
}

function bestVoice(): SpeechSynthesisVoice | undefined {
  const score = (v: SpeechSynthesisVoice) => {
    const l = v.lang.toLowerCase().replace('_', '-');
    if (!l.startsWith('es')) return -1;
    return (l === 'es-ar' ? 40 : l === 'es-es' ? 20 : l === 'es-us' || l === 'es-mx' ? 30 : 10)
      + (/natural|neural|premium|enhanced|google/i.test(v.name) ? 15 : 0);
  };
  return (window.speechSynthesis?.getVoices() ?? []).filter((v) => score(v) >= 0).sort((a, b) => score(b) - score(a))[0];
}
window.speechSynthesis?.getVoices(); // dispara la carga de voces

function tts(text: string) {
  const synth = window.speechSynthesis;
  if (!synth) return;
  synth.cancel();
  // En minúsculas: algunas voces deletrean el texto en mayúsculas.
  const u = new SpeechSynthesisUtterance(text.toLowerCase());
  const v = bestVoice();
  if (v) u.voice = v;
  u.lang = v?.lang ?? 'es-AR';
  u.rate = getRate();
  synth.speak(u);
}

export async function say(text: string): Promise<void> {
  stop();
  const mine = turn;
  for (const url of sources(slug(text))) {
    if (missing.has(url)) continue;
    const a = load(url);
    try {
      a.currentTime = 0;
      a.playbackRate = getRate();
      await a.play();
      if (mine !== turn) a.pause(); else playing = a;
      return;
    } catch (e) {
      if (mine !== turn) return;
      if (e instanceof DOMException && e.name === 'NotAllowedError') break; // sin gesto del usuario
      missing.add(url);
    }
  }
  if (mine === turn) tts(text);
}

let ctx: AudioContext | null = null;
function tone(freqs: number[]) {
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
    freqs.forEach((f, i) => {
      const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + i * 0.14;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g).connect(ctx!.destination);
      o.start(t);
      o.stop(t + 0.4);
    });
  } catch { /* sin audio */ }
}
export const soundOk = () => tone([523, 659, 784]);
export const soundRetry = () => tone([392, 349]);
