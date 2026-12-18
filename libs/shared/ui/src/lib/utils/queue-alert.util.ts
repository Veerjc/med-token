let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

/**
 * Unlocks Web Audio on first user tap/click so later WebSocket chimes play at full volume.
 */
export function unlockQueueAudio(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().catch(() => undefined);
  }
}

/**
 * Plays a loud, clear two-tone "ding-dong" chime twice using Web Audio API
 * with harmonic overtones tuned for mobile phone speakers.
 */
export function playDingDongTwice(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }

    const compressor = ctx.createDynamicsCompressor();
    compressor.connect(ctx.destination);

    const playBellNote = (freq: number, startOffset: number, duration: number) => {
      const start = ctx.currentTime + startOffset;

      // Fundamental (triangle) + bright octave harmonic (sine) for mobile speaker projection
      const oscMain = ctx.createOscillator();
      const oscHarm = ctx.createOscillator();
      const gainMain = ctx.createGain();
      const gainHarm = ctx.createGain();

      oscMain.type = 'triangle';
      oscMain.frequency.setValueAtTime(freq, start);

      oscHarm.type = 'sine';
      oscHarm.frequency.setValueAtTime(freq * 2, start);

      gainMain.gain.setValueAtTime(0.001, start);
      gainMain.gain.exponentialRampToValueAtTime(0.95, start + 0.015);
      gainMain.gain.exponentialRampToValueAtTime(0.001, start + duration);

      gainHarm.gain.setValueAtTime(0.001, start);
      gainHarm.gain.exponentialRampToValueAtTime(0.55, start + 0.015);
      gainHarm.gain.exponentialRampToValueAtTime(0.001, start + duration * 0.85);

      oscMain.connect(gainMain);
      oscHarm.connect(gainHarm);
      gainMain.connect(compressor);
      gainHarm.connect(compressor);

      oscMain.start(start);
      oscHarm.start(start);
      oscMain.stop(start + duration + 0.02);
      oscHarm.stop(start + duration + 0.02);
    };

    // Chime 1: Ding (987.77 Hz B5) -> Dong (783.99 Hz G5)
    playBellNote(987.77, 0.02, 0.28);
    playBellNote(783.99, 0.28, 0.42);

    // Chime 2: Ding (987.77 Hz B5) -> Dong (783.99 Hz G5)
    playBellNote(987.77, 0.82, 0.28);
    playBellNote(783.99, 1.08, 0.46);
  } catch {
    // Ignore audio errors if autoplay policy blocks before user gesture
  }
}

/**
 * Triggers browser/WebView vibration safely.
 */
export function triggerDeviceVibrate(pattern: number | number[] = [400, 120, 400]): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(pattern);
  }
}
