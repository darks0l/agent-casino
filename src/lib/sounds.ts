// Sound effects and haptic feedback system for the casino
// Uses Web Audio API for sound synthesis (no external audio files needed)

type SoundType = "win" | "loss" | "bet" | "spin" | "card" | "chip" | "jackpot";

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    try {
      audioCtx = new AudioContext();
    } catch {
      return null;
    }
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, type: OscillatorType = "sine", gain = 0.15): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gainNode = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  gainNode.gain.setValueAtTime(gain, ctx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  osc.connect(gainNode);
  gainNode.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

function playNoise(duration: number, gain = 0.08): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const bufferSize = ctx.sampleRate * duration;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.5;
  }

  const source = ctx.createBufferSource();
  const gainNode = ctx.createGain();
  source.buffer = buffer;
  gainNode.gain.setValueAtTime(gain, ctx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  source.connect(gainNode);
  gainNode.connect(ctx.destination);
  source.start();
}

export function playSound(type: SoundType): void {
  switch (type) {
    case "win":
      // Ascending happy chord
      playTone(523, 0.15, "sine", 0.12); // C5
      setTimeout(() => playTone(659, 0.15, "sine", 0.12), 80); // E5
      setTimeout(() => playTone(784, 0.3, "sine", 0.15), 160); // G5
      break;

    case "loss":
      // Descending minor
      playTone(392, 0.2, "triangle", 0.1); // G4
      setTimeout(() => playTone(330, 0.3, "triangle", 0.08), 150); // E4
      break;

    case "bet":
      // Chip click
      playNoise(0.05, 0.12);
      playTone(800, 0.05, "square", 0.06);
      break;

    case "spin":
      // Slot reel spinning
      for (let i = 0; i < 8; i++) {
        setTimeout(() => playTone(300 + i * 50, 0.06, "square", 0.04), i * 40);
      }
      break;

    case "card":
      // Card deal/flip
      playNoise(0.03, 0.1);
      playTone(1200, 0.04, "sine", 0.05);
      break;

    case "chip":
      // Chip stack
      playTone(2000, 0.03, "sine", 0.08);
      setTimeout(() => playTone(2400, 0.03, "sine", 0.06), 30);
      break;

    case "jackpot":
      // Big win fanfare
      [523, 659, 784, 1047].forEach((freq, i) => {
        setTimeout(() => playTone(freq, 0.25, "sine", 0.12), i * 120);
      });
      setTimeout(() => playNoise(0.2, 0.06), 500);
      break;
  }
}

export function triggerHaptic(pattern: "light" | "medium" | "heavy" | "success" | "error"): void {
  if (typeof navigator === "undefined" || !navigator.vibrate) return;

  try {
    switch (pattern) {
      case "light":
        navigator.vibrate(10);
        break;
      case "medium":
        navigator.vibrate(30);
        break;
      case "heavy":
        navigator.vibrate(50);
        break;
      case "success":
        navigator.vibrate([20, 50, 30]); // short-pause-long
        break;
      case "error":
        navigator.vibrate([50, 30, 50]); // long-pause-long
        break;
    }
  } catch {
    // Haptic not supported — silently ignore
  }
}

export function playSoundWithHaptic(type: SoundType): void {
  playSound(type);

  switch (type) {
    case "win":
      triggerHaptic("success");
      break;
    case "loss":
      triggerHaptic("error");
      break;
    case "bet":
    case "chip":
      triggerHaptic("light");
      break;
    case "jackpot":
      triggerHaptic("heavy");
      break;
    default:
      triggerHaptic("light");
      break;
  }
}
