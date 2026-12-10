type RewardStars = 1 | 2 | 3;
type Note = { frequency: number; offset: number; duration: number; endFrequency?: number };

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
} satisfies Record<RewardStars, Note[]>;

const incorrectMelody: Note[] = [
  { frequency: 440, endFrequency: 385, offset: 0, duration: 0.11 },
  { frequency: 340, endFrequency: 280, offset: 0.12, duration: 0.13 },
];

export function createRewardAudio() {
  let context: AudioContext | undefined;
  const activeNotes = new Map<OscillatorNode, { envelope: GainNode; destination: GainNode }>();
  let output: GainNode | undefined;
  let playbackId = 0;

  function unlock() {
    try {
      if (!context && typeof window.AudioContext === "function") {
        context = new window.AudioContext();
      }

      if (context && context.state !== "running" && context.state !== "closed") {
        return context.resume().catch(() => undefined);
      }
    } catch {
      // The game can continue when audio is unavailable.
    }
  }

  function stop() {
    playbackId++;
    output?.disconnect();
    output = undefined;
    for (const [oscillator, { envelope, destination }] of activeNotes) {
      oscillator.onended = null;
      oscillator.disconnect();
      envelope.disconnect();
      destination.disconnect();
      try {
        oscillator.stop();
      } catch {
        // A node that could not start is already silent.
      }
    }
    activeNotes.clear();
  }

  function playNotes(notes: Note[], volume: number, delay = 0) {
    const audio = context;
    if (!audio || audio.state !== "running") return;

    try {
      const destination = audio.createGain();
      output = destination;
      destination.connect(audio.destination);
      const start = audio.currentTime + delay;
      let remainingNotes = notes.length;
      for (const { frequency, endFrequency, offset, duration } of notes) {
        const oscillator = audio.createOscillator();
        const envelope = audio.createGain();
        const noteStart = start + offset;
        const noteEnd = noteStart + duration;

        activeNotes.set(oscillator, { envelope, destination });
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, noteStart);
        if (endFrequency !== undefined) {
          oscillator.frequency.linearRampToValueAtTime(endFrequency, noteEnd);
        }
        envelope.gain.setValueAtTime(0, noteStart);
        envelope.gain.linearRampToValueAtTime(volume, noteStart + 0.025);
        envelope.gain.linearRampToValueAtTime(0, noteEnd);
        oscillator.connect(envelope);
        envelope.connect(destination);
        oscillator.onended = () => {
          oscillator.disconnect();
          envelope.disconnect();
          activeNotes.delete(oscillator);
          if (--remainingNotes === 0) {
            destination.disconnect();
            if (output === destination) output = undefined;
          }
        };
        oscillator.start(noteStart);
        oscillator.stop(noteEnd);
      }
    } catch {
      stop();
    }
  }

  function play(stars: RewardStars) {
    stop();
    window.speechSynthesis?.cancel();
    playNotes(rewardMelodies[stars], 0.06);
  }

  function playIncorrectSound() {
    const resume = unlock();
    const request = ++playbackId;
    const start = () => {
      const audio = context;
      if (request !== playbackId || audio?.state !== "running") return;

      try {
        window.speechSynthesis?.cancel();
        const previous = output;
        if (previous) {
          const now = audio.currentTime;
          const release = 0.012;
          previous.gain.setValueAtTime(1, now);
          previous.gain.linearRampToValueAtTime(0, now + release);
          // The retiring notes disconnect in their onended handlers.
          for (const [oscillator, { destination }] of activeNotes) {
            if (destination === previous) oscillator.stop(now + release);
          }
          playNotes(incorrectMelody, 0.0875, release);
        } else {
          playNotes(incorrectMelody, 0.0875);
        }
      } catch {
        stop();
      }
    };

    if (context?.state === "running") start();
    else void resume?.then(start).catch(() => undefined);
  }

  function dispose() {
    stop();
    if (context && context.state !== "closed") {
      void context.close().catch(() => undefined);
    }
    context = undefined;
  }

  return { unlock, play, playIncorrectSound, stop, dispose };
}
