/*
 * Short UI sounds made with the Web Audio API (no audio files to download).
 *
 *   primeChime()        call synchronously inside the click/submit handler: browsers (Safari
 *                       above all) only let audio start from a user gesture, and the result of a
 *                       form arrives after an await
 *   playChime("success" | "error")
 *
 * "success" is a bright two-note bell ("ting-ting"); "error" a soft, low falling pair. Both are
 * quiet and short; nothing plays if the browser has no Web Audio or refuses it.
 */

let ctx = null;

export function primeChime() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === "suspended") ctx.resume();
  } catch {
    ctx = null;
  }
}

/** One bell-like note: a sine with a quieter inharmonic overtone, fast attack, long decay. */
function bell(at, freq, { gain = 0.14, decay = 1.1, type = "sine", overtone = 2.76 } = {}) {
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, at);
  out.gain.exponentialRampToValueAtTime(gain, at + 0.008);
  out.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  out.connect(ctx.destination);

  const partials = [
    [freq, 1],
    [freq * overtone, 0.18],
  ];
  for (const [f, level] of partials) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f, at);
    g.gain.value = level;
    osc.connect(g).connect(out);
    osc.start(at);
    osc.stop(at + decay + 0.05);
  }
}

export function playChime(kind = "success") {
  if (!ctx || ctx.state === "closed") return;
  try {
    const t = ctx.currentTime + 0.02;
    if (kind === "success") {
      bell(t, 1318.5); // E6
      bell(t + 0.11, 1975.5, { gain: 0.11, decay: 1.4 }); // B6
    } else {
      bell(t, 523.25, { gain: 0.09, decay: 0.5, type: "triangle", overtone: 2 }); // C5
      bell(t + 0.14, 392, { gain: 0.08, decay: 0.7, type: "triangle", overtone: 2 }); // G4
    }
  } catch {
    // Sound is a nicety: never let it break the form.
  }
}
