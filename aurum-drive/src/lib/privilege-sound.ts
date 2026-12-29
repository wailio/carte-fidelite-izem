'use client'

import type { PrivilegeLevel } from '@/lib/privilege-config'

declare global {
  interface Window {
    __IZEM_PRIVILEGE_AUDIO_CTX__?: AudioContext
    webkitAudioContext?: typeof AudioContext
  }
}

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (window.__IZEM_PRIVILEGE_AUDIO_CTX__) {
    return window.__IZEM_PRIVILEGE_AUDIO_CTX__
  }
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  try {
    const ctx = new Ctx()
    window.__IZEM_PRIVILEGE_AUDIO_CTX__ = ctx
    return ctx
  } catch {
    return null
  }
}

/**
 * Unlocks/resumes the shared Web Audio context synchronously inside user interactions
 * (e.g. login submit click, card tap, or first screen touch).
 */
export async function unlockPrivilegeAudio(): Promise<boolean> {
  const ctx = getOrCreateAudioContext()
  if (!ctx) return false
  if (ctx.state === 'running') return true
  try {
    await ctx.resume()
    return (ctx.state as AudioContextState) === 'running'
  } catch {
    return false
  }
}

export function isPrivilegeAudioUnlocked(): boolean {
  if (typeof window === 'undefined') return false
  const ctx = window.__IZEM_PRIVILEGE_AUDIO_CTX__
  return Boolean(ctx && ctx.state === 'running')
}

/**
 * Plays a refined studio-crafted transformation sound:
 * 1) Velvety rising air sweep ("ssss..." bandpass-filtered noise)
 * 2) Plush low-mid pressure bloom ("fuu..." warm glide)
 * 3) Unique luxury harmonic chime per tier (Warm Sovereign Gold vs Cryo Platinum Prism)
 */
export async function playLevelTransformSound(
  targetLevel: PrivilegeLevel
): Promise<'played' | 'suspended' | 'unavailable'> {
  const ctx = getOrCreateAudioContext()
  if (!ctx) return 'unavailable'

  if (ctx.state === 'suspended') {
    try {
      await ctx.resume()
    } catch {
      // ignore
    }
  }

  if (ctx.state !== 'running') {
    return 'suspended'
  }

  try {
    const now = ctx.currentTime + 0.02
    const master = ctx.createGain()
    master.gain.setValueAtTime(0.62, now)
    master.connect(ctx.destination)

    const isPlatinum = targetLevel === 'platinum'

    // ─── Layer 1: "ssss" Silky Aerodynamic Sweep (0.00s -> 1.35s) ───────────────
    const noiseDuration = 1.45
    const bufferSize = Math.floor(ctx.sampleRate * noiseDuration)
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = noiseBuffer.getChannelData(0)
    // Gently shaped pink-leaning white noise for smoother silk texture
    let b0 = 0
    let b1 = 0
    let b2 = 0
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.99765 * b0 + white * 0.099046
      b1 = 0.963 * b1 + white * 0.2965164
      b2 = 0.57 * b2 + white * 1.0526913
      data[i] = (b0 + b1 + b2 + white * 0.18) * 0.16
    }

    const noiseSrc = ctx.createBufferSource()
    noiseSrc.buffer = noiseBuffer

    const bandpass = ctx.createBiquadFilter()
    bandpass.type = 'bandpass'
    bandpass.Q.setValueAtTime(isPlatinum ? 2.8 : 2.2, now)
    bandpass.frequency.setValueAtTime(isPlatinum ? 680 : 520, now)
    bandpass.frequency.exponentialRampToValueAtTime(
      isPlatinum ? 4100 : 3100,
      now + 0.68
    )
    bandpass.frequency.exponentialRampToValueAtTime(
      isPlatinum ? 1200 : 880,
      now + 1.32
    )

    const airGain = ctx.createGain()
    airGain.gain.setValueAtTime(0.0001, now)
    airGain.gain.exponentialRampToValueAtTime(0.24, now + 0.42)
    airGain.gain.exponentialRampToValueAtTime(0.16, now + 0.74)
    airGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.36)

    noiseSrc.connect(bandpass)
    bandpass.connect(airGain)
    airGain.connect(master)
    noiseSrc.start(now)
    noiseSrc.stop(now + noiseDuration)

    // ─── Layer 2: "fuu" Plush Sub-Warmth Solidification (0.42s -> 1.55s) ────────
    const subOsc = ctx.createOscillator()
    subOsc.type = 'triangle'
    subOsc.frequency.setValueAtTime(isPlatinum ? 108 : 92, now + 0.4)
    subOsc.frequency.exponentialRampToValueAtTime(
      isPlatinum ? 182 : 148,
      now + 0.92
    )
    subOsc.frequency.exponentialRampToValueAtTime(
      isPlatinum ? 140 : 112,
      now + 1.48
    )

    const subFilter = ctx.createBiquadFilter()
    subFilter.type = 'lowpass'
    subFilter.frequency.setValueAtTime(280, now + 0.4)

    const subGain = ctx.createGain()
    subGain.gain.setValueAtTime(0.0001, now + 0.4)
    subGain.gain.exponentialRampToValueAtTime(0.11, now + 0.78)
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.52)

    subOsc.connect(subFilter)
    subFilter.connect(subGain)
    subGain.connect(master)
    subOsc.start(now + 0.4)
    subOsc.stop(now + 1.55)

    // ─── Layer 3: Unique Sovereign Tier Chord at Transformation Peak (~0.76s) ────
    const notes = isPlatinum
      ? [
          { freq: 659.25, delay: 0.76, gain: 0.055, decay: 1.5 }, // E5
          { freq: 987.77, delay: 0.81, gain: 0.048, decay: 1.55 }, // B5
          { freq: 1479.98, delay: 0.86, gain: 0.036, decay: 1.6 }, // F#6
          { freq: 1975.53, delay: 0.92, gain: 0.022, decay: 1.35 }, // B6 crystalline halo
        ]
      : [
          { freq: 523.25, delay: 0.76, gain: 0.06, decay: 1.45 }, // C5
          { freq: 783.99, delay: 0.81, gain: 0.05, decay: 1.5 }, // G5
          { freq: 1174.66, delay: 0.86, gain: 0.035, decay: 1.55 }, // D6
          { freq: 1318.51, delay: 0.92, gain: 0.02, decay: 1.3 }, // E6 golden warmth
        ]

    for (const n of notes) {
      const start = now + n.delay
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(n.freq, start)

      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, start)
      g.gain.exponentialRampToValueAtTime(n.gain, start + 0.038)
      g.gain.exponentialRampToValueAtTime(0.0001, start + n.decay)

      osc.connect(g)
      g.connect(master)
      osc.start(start)
      osc.stop(start + n.decay + 0.04)
    }

    return 'played'
  } catch {
    return 'unavailable'
  }
}

/**
 * Tactile crisp chime when confirming "Continuer" after the upgrade reveal.
 */
export function playConfirmContinueSound(targetLevel: PrivilegeLevel): void {
  const ctx = getOrCreateAudioContext()
  if (!ctx || ctx.state !== 'running') return
  try {
    const now = ctx.currentTime
    const freq = targetLevel === 'platinum' ? 987.77 : 783.99
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq * 0.94, now)
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.045)

    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.exponentialRampToValueAtTime(0.055, now + 0.014)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22)

    osc.connect(g)
    g.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.24)
  } catch {
    // ignore audio error
  }
}
