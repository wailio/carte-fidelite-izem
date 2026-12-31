'use client'

import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import {
  X,
  Eye,
  EyeOff,
  Wand2,
  Copy,
  Check,
  Sparkles,
  RotateCw,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { PrivilegeCard } from '@/components/privilege/PrivilegeCard'
import {
  PRIVILEGE_LEVEL_ORDER,
  PrivilegeLevel,
  thresholdLevelForPoints,
  PRIVILEGE_LEVEL_RANK,
} from '@/lib/privilege-config'
import { usePrivilegeLevels } from '@/hooks/usePrivilegeLevels'
import { invalidateAdminCache } from '@/lib/admin-cache'
import type { AdminClientDetail } from '@/lib/privilege-repo'
import { showIosToast } from '@/components/ui/ios-dialog'

interface ClientCreateModalProps {
  open: boolean
  onClose: () => void
  onCreated: (client: AdminClientDetail) => void
}

function slugifyUsername(first: string, last: string): string {
  const clean = `${first}.${last}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, '')
    .replace(/^\.+|\.+$/g, '')
  return clean.slice(0, 28)
}

function generatePassword(): string {
  const words = ['Izem', 'Alger', 'Atlas', 'Soleil', 'Oran', 'Casbah']
  const w = words[Math.floor(Math.random() * words.length)]
  const num = Math.floor(100 + Math.random() * 899)
  return `${w}${num}!`
}

export function ClientCreateModal({
  open,
  onClose,
  onCreated,
}: ClientCreateModalProps) {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [username, setUsername] = useState('')
  const [usernameTouched, setUsernameTouched] = useState(false)
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(true)
  const [pastRentals, setPastRentals] = useState('')
  const [pastSpending, setPastSpending] = useState('')
  const [initialPoints, setInitialPoints] = useState('')
  const [level, setLevel] = useState<PrivilegeLevel>('silver')
  const [cardSide, setCardSide] = useState<'front' | 'back'>('front')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [isMounted, setIsMounted] = useState(false)
  const [isActive, setIsActive] = useState(false)
  const closeTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const [createdInfo, setCreatedInfo] = useState<{
    client: AdminClientDetail
    plainPassword: string
  } | null>(null)
  const [copiedCreds, setCopiedCreds] = useState(false)

  useEffect(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    if (!open) {
      setIsActive(false)
      const t = setTimeout(() => {
        setIsMounted(false)
      }, 280)
      return () => clearTimeout(t)
    }
    setIsMounted(true)
    setIsActive(false)
    let raf2 = 0
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setIsActive(true)
      })
    })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
      window.removeEventListener('keydown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    if (!usernameTouched && (firstName || lastName)) {
      setUsername(slugifyUsername(firstName, lastName))
    }
  }, [firstName, lastName, usernameTouched])

  const { levels, snapshot } = usePrivilegeLevels()

  if (!isMounted) return null

  const numericPts = Math.trunc(Number(initialPoints) || 0)
  const minPtsForLevel = levels[level].threshold
  const autoLevelByPts = thresholdLevelForPoints(numericPts, snapshot)
  const effectiveLevel: PrivilegeLevel =
    PRIVILEGE_LEVEL_RANK[autoLevelByPts] > PRIVILEGE_LEVEL_RANK[level]
      ? autoLevelByPts
      : level

  function handleSelectLevel(lvl: PrivilegeLevel) {
    const prevThreshold = levels[level].threshold
    const nextThreshold = levels[lvl].threshold
    setLevel(lvl)
    const cur = initialPoints.trim() === '' ? null : Math.trunc(Number(initialPoints) || 0)
    if (cur === null || cur < nextThreshold || cur === prevThreshold) {
      setInitialPoints(nextThreshold > 0 ? String(nextThreshold) : '')
    }
  }

  function resetForm() {
    setFirstName('')
    setLastName('')
    setPhone('')
    setUsername('')
    setUsernameTouched(false)
    setPassword('')
    setShowPw(true)
    setPastRentals('')
    setPastSpending('')
    setInitialPoints('')
    setLevel('silver')
    setCardSide('front')
    setError('')
    setCreatedInfo(null)
    setCopiedCreds(false)
  }

  function handleClose() {
    setIsActive(false)
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    closeTimerRef.current = setTimeout(() => {
      setIsMounted(false)
      resetForm()
      onClose()
    }, 190)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (numericPts < minPtsForLevel) {
      setError(
        `Le minimum pour la carte ${levels[level].name} est de ${minPtsForLevel} points.`
      )
      return
    }
    setSubmitting(true)

    try {
      const res = await fetch('/api/admin/privilege/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName,
          lastName,
          phone,
          username,
          password,
          pastRentals: Number(pastRentals) || 0,
          pastSpending: Number(pastSpending) || 0,
          initialPoints: Number(initialPoints) || 0,
          level,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data?.error || 'Impossible de créer le client')
        setSubmitting(false)
        return
      }

      invalidateAdminCache(['dashboard', 'clients', 'activity'])
      onCreated(data.client)
      setCreatedInfo({ client: data.client, plainPassword: password })
      showIosToast(`Carte ${levels[data.client.level as PrivilegeLevel].name} créée pour ${data.client.fullName}`)
    } catch {
      setError('Erreur réseau lors de la création')
    } finally {
      setSubmitting(false)
    }
  }

  function handleCopyCredentials() {
    if (!createdInfo) return
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://izem-carte-fidelite.vercel.app'
    const text = `Nom d'utilisateur: ${createdInfo.client.username}\n\nMot de passe: ${createdInfo.plainPassword}\n\nLien: ${origin}/carte-fid`

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {})
    }
    setCopiedCreds(true)
    showIosToast('Identifiants copiés dans le presse-papiers')
    setTimeout(() => setCopiedCreds(false), 2500)
  }

  if (typeof document === 'undefined') return null

  return createPortal(
    <div
      className="fixed inset-0 z-[9990] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-client-title"
    >
      <div
        className={`fixed inset-0 transition-opacity ease-out cursor-pointer ${
          isActive ? 'duration-260 opacity-100' : 'duration-180 opacity-0'
        }`}
        style={{
          backgroundColor: 'rgba(15, 23, 42, 0.48)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
        }}
        onClick={handleClose}
      />

      <div
        className={`relative z-10 w-full bg-white rounded-[26px] border border-black/10 shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] transition-[transform,opacity] ease-[cubic-bezier(0.32,0.72,0,1)] ${
          isActive
            ? 'duration-[280ms] opacity-100 scale-100 translate-y-0'
            : 'duration-[180ms] opacity-0 scale-[0.95] translate-y-2'
        }`}
        style={{
          maxWidth: 'min(780px, calc(100vw - 24px))',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-100 shrink-0 bg-white/95">
          <div>
            <h2
              id="create-client-title"
              className="text-[17px] font-bold text-slate-900 m-0"
            >
              {createdInfo ? 'Compte Privilège prêt' : 'Nouveau client fidèle'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 m-0">
              {createdInfo
                ? 'Transmettez ces identifiants au client pour accéder à sa carte.'
                : 'Créez la carte et les identifiants remis en agence.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fermer"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {createdInfo ? (
          /* Post-save Credentials View */
          <div className="p-6 overflow-y-auto space-y-5">
            <div className="flex flex-col sm:flex-row items-center gap-6 bg-slate-50/90 border border-slate-200/80 rounded-2xl p-5">
              <div className="w-40 shrink-0">
                <PrivilegeCard level={createdInfo.client.level} variant="medium" />
              </div>

              <div className="flex-1 min-w-0 w-full space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <p className="text-xs font-mono text-slate-400 m-0">
                      {createdInfo.client.memberNumber}
                    </p>
                    <h3 className="text-lg font-extrabold text-slate-900 m-0">
                      {createdInfo.client.fullName}
                    </h3>
                  </div>
                  <span
                    className="px-2.5 py-0.5 rounded-full text-xs font-bold"
                    style={{
                      background: levels[createdInfo.client.level].colors.badgeBg,
                      color: levels[createdInfo.client.level].colors.badgeText,
                      border: `1px solid ${levels[createdInfo.client.level].colors.badgeBorder}`,
                    }}
                  >
                    {levels[createdInfo.client.level].name} ·{' '}
                    {createdInfo.client.pointsBalance} pts
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="bg-white rounded-xl border border-slate-200 p-3">
                    <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 m-0">
                      Nom d&apos;utilisateur
                    </p>
                    <p className="text-sm font-mono font-bold text-slate-900 mt-0.5 m-0 select-all">
                      {createdInfo.client.username}
                    </p>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200 p-3">
                    <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 m-0">
                      Mot de passe
                    </p>
                    <p className="text-sm font-mono font-bold text-slate-900 mt-0.5 m-0 select-all">
                      {createdInfo.plainPassword}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleCopyCredentials}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer active:scale-[0.98] transition-all"
              >
                {copiedCreds ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Identifiants copiés</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copier les identifiants</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer transition-colors"
              >
                Terminer
              </button>
            </div>
          </div>
        ) : (
          /* Creation Form + Live Card Preview */
          <form onSubmit={handleSubmit} className="overflow-y-auto p-5 sm:p-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Form Inputs (7 cols) */}
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                      Prénom *
                    </label>
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Ex : Karim"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-[13.5px] text-slate-900 focus:outline-none focus:border-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                      Nom *
                    </label>
                    <input
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Ex : Benali"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-[13.5px] text-slate-900 focus:outline-none focus:border-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                      Téléphone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0550 12 34 56"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-[13.5px] text-slate-900 focus:outline-none focus:border-slate-900 tnum"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                      Nom d&apos;utilisateur *
                    </label>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => {
                        setUsernameTouched(true)
                        setUsername(e.target.value)
                      }}
                      placeholder="karim.benali"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-[13.5px] font-mono text-slate-900 focus:outline-none focus:border-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11.5px] font-semibold text-slate-600">
                      Mot de passe client *
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setPassword(generatePassword())
                        setShowPw(true)
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B7584] hover:underline cursor-pointer"
                    >
                      <Wand2 className="w-3 h-3" />
                      Générer
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPw ? 'text' : 'password'}
                      required
                      minLength={4}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Au moins 4 caractères"
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-200 text-[13.5px] font-mono text-slate-900 focus:outline-none focus:border-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw(!showPw)}
                      aria-label={showPw ? 'Masquer' : 'Afficher'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-800 p-1 cursor-pointer"
                    >
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div>
                    <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                      Locations passées
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={pastRentals}
                      onChange={(e) => setPastRentals(e.target.value)}
                      placeholder="0"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-[13.5px] text-slate-900 focus:outline-none focus:border-slate-900 tnum"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                      Déjà dépensé (DA)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={pastSpending}
                      onChange={(e) => setPastSpending(e.target.value)}
                      placeholder="0"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-[13.5px] text-slate-900 focus:outline-none focus:border-slate-900 tnum"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">
                      Points de départ
                    </label>
                    <input
                      type="number"
                      min={minPtsForLevel}
                      value={initialPoints}
                      onChange={(e) => setInitialPoints(e.target.value)}
                      onBlur={() => {
                        if (
                          minPtsForLevel > 0 &&
                          (initialPoints.trim() === '' || (Number(initialPoints) || 0) < minPtsForLevel)
                        ) {
                          setInitialPoints(String(minPtsForLevel))
                        }
                      }}
                      placeholder={minPtsForLevel > 0 ? `Min. ${minPtsForLevel}` : 'Ex : 120'}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-[13.5px] text-slate-900 focus:outline-none focus:border-slate-900 tnum"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11.5px] font-semibold text-slate-600 mb-1.5">
                    Carte Privilège
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {PRIVILEGE_LEVEL_ORDER.map((lvl) => {
                      const def = levels[lvl]
                      const selected = effectiveLevel === lvl
                      return (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => handleSelectLevel(lvl)}
                          className="py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-2"
                          style={{
                            background: selected ? '#0F172A' : '#FFFFFF',
                            color: selected ? '#FFFFFF' : '#334155',
                            borderColor: selected ? '#0F172A' : '#E2E8F0',
                          }}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ background: def.colors.donutHex }}
                          />
                          <span>{def.name}</span>
                        </button>
                      )
                    })}
                  </div>
                  {autoLevelByPts !== level &&
                    PRIVILEGE_LEVEL_RANK[autoLevelByPts] > PRIVILEGE_LEVEL_RANK[level] && (
                      <p className="text-[11px] text-emerald-700 font-medium mt-1.5 m-0 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        Avec {numericPts} pts, la carte démarre automatiquement en{' '}
                        <strong>{levels[autoLevelByPts].name}</strong>.
                      </p>
                    )}
                </div>

                {error && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
              </div>

              {/* Right Column: Live Card Preview (5 cols) */}
              <div className="lg:col-span-5 bg-slate-50/90 border border-slate-200/80 rounded-2xl p-5 flex flex-col items-center">
                <div className="w-full flex items-center justify-between mb-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Aperçu en direct
                  </span>
                  <button
                    type="button"
                    onClick={() => setCardSide(cardSide === 'front' ? 'back' : 'front')}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    <RotateCw className="w-3 h-3" />
                    {cardSide === 'front' ? 'Voir le verso' : 'Voir le recto'}
                  </button>
                </div>

                <div className="w-48 my-2">
                  <PrivilegeCard level={effectiveLevel} variant="large" side={cardSide} />
                </div>

                <div className="w-full mt-4 pt-3 border-t border-slate-200/80 space-y-2 text-center">
                  <p className="text-sm font-bold text-slate-900 m-0">
                    {firstName || lastName ? `${firstName} ${lastName}`.trim() : 'Nouveau membre'}
                  </p>
                  <p className="text-xs text-slate-500 m-0">
                    Niveau{' '}
                    <strong style={{ color: levels[effectiveLevel].colors.accentText }}>
                      {levels[effectiveLevel].name}
                    </strong>{' '}
                    · <span className="tnum">{numericPts} pts</span>
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                    {levels[effectiveLevel].highlights.map((h) => (
                      <span
                        key={h.id}
                        className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10.5px] font-medium text-slate-700"
                      >
                        {h.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 mt-6 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold cursor-pointer active:scale-[0.98] transition-all"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Créer la carte Privilège</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  )
}
