// Synthesized feedback sounds (FR-SOUND-01) — no audio files, no network.
// AudioContext is created/resumed on first user gesture per Safari rules.

import { useApp } from '../state/store'

type SfxName = 'fill' | 'done' | 'undo' | 'sticker' | 'pop' | 'wrong' | 'reveal'

let ctx: AudioContext | null = null

function ensureCtx(): AudioContext | null {
  try {
    if (!ctx) ctx = new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

// Unlock audio on the first tap anywhere
if (typeof document !== 'undefined') {
  const unlock = () => {
    ensureCtx()
    document.removeEventListener('pointerdown', unlock)
  }
  document.addEventListener('pointerdown', unlock, { once: true })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ctx?.state === 'suspended') void ctx.resume()
  })
}

function tone(freq: number, dur: number, type: OscillatorType, gain: number, when = 0, slideTo?: number) {
  const c = ensureCtx()
  if (!c) return
  const t0 = c.currentTime + when
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur)
  g.gain.setValueAtTime(0, t0)
  g.gain.linearRampToValueAtTime(gain, t0 + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(g).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
}

export function play(name: SfxName) {
  if (!useApp.getState().settings.sounds) return
  switch (name) {
    case 'fill':
      tone(520, 0.12, 'sine', 0.25, 0, 780)
      break
    case 'pop':
      tone(300, 0.08, 'triangle', 0.3, 0, 600)
      break
    case 'sticker':
      tone(440, 0.1, 'triangle', 0.25)
      tone(660, 0.12, 'triangle', 0.2, 0.06)
      break
    case 'undo':
      tone(400, 0.1, 'sine', 0.2, 0, 250)
      break
    case 'wrong':
      tone(220, 0.15, 'sine', 0.18, 0, 180)
      break
    case 'done':
      tone(523, 0.15, 'triangle', 0.25)
      tone(659, 0.15, 'triangle', 0.25, 0.12)
      tone(784, 0.3, 'triangle', 0.25, 0.24)
      break
    case 'reveal':
      tone(523, 0.12, 'sine', 0.2)
      tone(659, 0.12, 'sine', 0.2, 0.08)
      tone(784, 0.12, 'sine', 0.2, 0.16)
      tone(1046, 0.4, 'sine', 0.25, 0.24)
      break
  }
}
