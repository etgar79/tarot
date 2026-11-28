// Read-aloud with the browser's own Hebrew voice (Web Speech API).
const synth = window.speechSynthesis;
let queue = [], on = false, btn = null, rate = 1;
const voice = () => synth?.getVoices().find(v => /^he|iw/i.test(v.lang)) || null;
export const ttsAvailable = () => !!synth;
export const hasHebrew = () => !!voice();
function chunks(text) {
  const out = []; let cur = '';
  for (const s of text.replace(/\s+/g, ' ').split(/(?<=[.!?:;])\s+/)) {
    if ((cur + ' ' + s).length > 220 && cur) { out.push(cur); cur = s; } else cur = cur ? cur + ' ' + s : s;
  }
  if (cur) out.push(cur); return out;
}
function label(t) { if (btn?.isConnected) btn.innerHTML = t; }
function next() {
  if (!on || !queue.length) { stop(); return; }
  const u = new SpeechSynthesisUtterance(queue.shift());
  u.lang = 'he-IL'; const v = voice(); if (v) u.voice = v; u.rate = rate;
  u.onend = next; u.onerror = () => stop();
  synth.speak(u);
}
export function stop() { on = false; queue = []; synth?.cancel(); label('🔊 הקראה'); }
export function toggle(text, el, r = 1) {
  if (!synth) return 'none';
  if (on && el === btn) { if (synth.paused) { synth.resume(); label('⏸ השהיה'); } else { synth.pause(); label('▶ המשך'); } return 'toggle'; }
  stop(); btn = el; rate = r; queue = chunks(text); on = true; label('⏸ השהיה'); next();
  return voice() ? 'ok' : 'novoice';
}
synth?.getVoices(); if (synth) synth.onvoiceschanged = () => synth.getVoices();
