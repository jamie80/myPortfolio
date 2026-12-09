type RewardStars = 1 | 2 | 3;

// The first three note offsets follow the 200 ms stagger of the gold stars.
const rewardMelodies = {
  1: [{ frequency: 523.25, offset: 0, duration: 0.24 }],
  2: [
    { frequency: 523.25, offset: 0, duration: 0.23 },
    { frequency: 659.25, offset: 0.2, duration: 0.28 },
  ],
  3: [
    { frequency: 523.25, offset: 0, duration: 0.23 },
    { frequency: 659.25, offset: 0.2, duration: 0.23 },
    { frequency: 783.99, offset: 0.4, duration: 0.23 },
    { frequency: 1046.5, offset: 0.62, duration: 0.28 },
  ],
} satisfies Record<RewardStars, { frequency: number; offset: number; duration: number }[]>;

export function createRewardAudio() {
  let context: AudioContext | undefined;
  const activeNotes = new Map<OscillatorNode, GainNode>();

  function unlock() {
    try {
      if (!context && typeof window.AudioContext === "function") {
        context = new window.AudioContext();
      }

      if (context && context.state !== "running" && context.state !== "closed") {
        void context.resume().catch(() => undefined);
      }
    } catch {
      // The game can continue when audio is unavailable.
    }
  }

  function stop() {
    for (const [oscillator, envelope] of activeNotes) {
      oscillator.onended = null;
      oscillator.disconnect();
      envelope.disconnect();
      try {
        oscillator.stop();
      } catch {
        // A node that could not start is already silent.
      }
    }
    activeNotes.clear();
  }

  function play(stars: RewardStars) {
    stop();
    const audio = context;
    if (!audio || audio.state !== "running") return;

    try {
      const start = audio.currentTime;
      for (const { frequency, offset, duration } of rewardMelodies[stars]) {
        const oscillator = audio.createOscillator();
        const envelope = audio.createGain();
        const noteStart = start + offset;
        const noteEnd = noteStart + duration;

        activeNotes.set(oscillator, envelope);
        oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        envelope.gain.setValueAtTime(0, noteStart);
        envelope.gain.linearRampToValueAtTime(0.06, noteStart + 0.025);
        envelope.gain.linearRampToValueAtTime(0, noteEnd);
        oscillator.connect(envelope);
        envelope.connect(audio.destination);
        oscillator.onended = () => {
          oscillator.disconnect();
          envelope.disconnect();
          activeNotes.delete(oscillator);
        };
        oscillator.start(noteStart);
        oscillator.stop(noteEnd);
      }
    } catch {
      stop();
    }
  }

  function dispose() {
    stop();
    if (context && context.state !== "closed") {
      void context.close().catch(() => undefined);
    }
    context = undefined;
  }

  return { unlock, play, stop, dispose };
}
