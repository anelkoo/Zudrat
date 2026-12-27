import { type GameEvent } from './game.svelte.ts'

let ctx: AudioContext | undefined

function tone(freq: number, at: number, length: number, volume = 0.12, type: OscillatorType = 'triangle') {
  const start = ctx!.currentTime + at
  const osc = new OscillatorNode(ctx!, { type, frequency: freq })
  const gain = new GainNode(ctx!, { gain: volume })
  gain.gain.setValueAtTime(volume, start)
  gain.gain.exponentialRampToValueAtTime(0.001, start + length)
  osc.connect(gain).connect(ctx!.destination)
  osc.start(start)
  osc.stop(start + length)
}

/** A short burst of filtered noise: a card on the table, or a fist when it is low and long. */
function thud(freq: number, at: number, length: number, volume = 0.5) {
  const frames = Math.ceil(ctx!.sampleRate * length)
  const buffer = new AudioBuffer({ length: frames, sampleRate: ctx!.sampleRate })
  const data = buffer.getChannelData(0)
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames) ** 3
  const source = new AudioBufferSourceNode(ctx!, { buffer })
  const filter = new BiquadFilterNode(ctx!, { type: 'lowpass', frequency: freq })
  source.connect(filter).connect(new GainNode(ctx!, { gain: volume })).connect(ctx!.destination)
  source.start(ctx!.currentTime + at)
}

const SOUNDS: Record<GameEvent, () => void> = {
  play: () => thud(2400, 0, 0.07),
  trick: () => (thud(2400, 0, 0.07), thud(1200, 0.12, 0.09)),
  cheat: () => (thud(5000, 0, 0.14, 0.15), tone(180, 0.05, 0.2, 0.08, 'sine')),
  drink: () => [900, 700, 520].forEach((f, i) => tone(f, i * 0.1, 0.09, 0.1, 'sine')),
  coin: () => (tone(1320, 0, 0.1, 0.08), tone(1760, 0.07, 0.25, 0.08)),
  close: () => (thud(300, 0, 0.35, 1.4), thud(1500, 0.02, 0.1)),
  win: () => [392, 494, 587, 784].forEach((f, i) => tone(f, i * 0.09, 0.3)),
  lose: () => [330, 294, 247].forEach((f, i) => tone(f, i * 0.14, 0.35)),
  caught: () => (thud(250, 0, 0.5, 1.6), [220, 208, 196, 147].forEach((f, i) => tone(f, 0.15 + i * 0.16, 0.4, 0.14, 'sawtooth'))),
}

export function playSound(event: GameEvent) {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    SOUNDS[event]()
  } catch {
    // no audio device, the game works without sound
  }
}
