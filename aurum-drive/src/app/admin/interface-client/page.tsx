'use client'

import React, { Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import QRCode from 'qrcode'
import {
  Award,
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Moon,
  Printer,
  QrCode as QrIcon,
  Sparkles,
  Sun,
} from 'lucide-react'
import {
  PRIVILEGE_LEVEL_ORDER,
  PRIVILEGE_LEVELS,
  PrivilegeLevel,
  isPrivilegeLevel,
} from '@/lib/privilege-config'
import { PrivilegeCard } from '@/components/privilege/PrivilegeCard'
import { PrivilegeClientView } from '@/components/privilege/PrivilegeClientView'
import { showIosToast } from '@/components/ui/ios-dialog'
import { usePrivilegeLevels } from '@/hooks/usePrivilegeLevels'
import { animDelay } from '@/components/admin/AdminMotion'

const DEMO_CARD_HOLDERS: Record<
  PrivilegeLevel,
  { name: string; points: number; memberNumber: string; thresholdLabel: string }
> = {
  silver: {
    name: 'Nassim Kaci',
    points: 120,
    memberNumber: 'IZM-005',
    thresholdLabel: '0 pts · Entrée',
  },
  gold: {
    name: 'Karim Benali',
    points: 385,
    memberNumber: 'IZM-001',
    thresholdLabel: '300 pts requis',
  },
  platinum: {
    name: 'Amina Dahmani',
    points: 620,
    memberNumber: 'IZM-002',
    thresholdLabel: '500 pts requis',
  },
}

const PHONE_SCALE = 0.603
const PHONE_DISPLAY_WIDTH = Math.round(414 * PHONE_SCALE)
const PHONE_DISPLAY_HEIGHT = Math.round(868 * PHONE_SCALE)

function InterfaceClientContent() {
  const searchParams = useSearchParams()
  const initialParam = searchParams.get('niveau')
  const [selectedLevel, setSelectedLevel] = useState<PrivilegeLevel>(
    isPrivilegeLevel(initialParam) ? initialParam : 'silver'
  )
  const [previewScreen, setPreviewScreen] = useState<'home' | 'login'>('home')
  const [previewTheme, setPreviewTheme] = useState<'light' | 'dark'>('dark')
  const [baseUrl, setBaseUrl] = useState<string>('http://localhost:3000')
  const [qrDataUrl, setQrDataUrl] = useState<string>('')
  const [copied, setCopied] = useState(false)
  const [isCardDropdownOpen, setIsCardDropdownOpen] = useState(false)
  const cardDropdownRef = useRef<HTMLDivElement>(null)
  const phoneScrollRef = useRef<HTMLDivElement>(null)
  const demoScrollAbortRef = useRef<boolean>(false)

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.origin) {
      setBaseUrl(window.location.origin)
    }
  }, [])

  useEffect(() => {
    const param = searchParams.get('niveau')
    if (isPrivilegeLevel(param)) {
      setSelectedLevel(param)
    }
  }, [searchParams])

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        cardDropdownRef.current &&
        !cardDropdownRef.current.contains(event.target as Node)
      ) {
        setIsCardDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const { levels: liveLevels, snapshot: liveSnapshot } = usePrivilegeLevels()
  const def = liveLevels[selectedLevel]
  const holder = {
    ...DEMO_CARD_HOLDERS[selectedLevel],
    thresholdLabel:
      selectedLevel === 'silver'
        ? `${def.threshold} pts · Entrée`
        : `${def.threshold} pts requis`,
  }
  const levelIndex = PRIVILEGE_LEVEL_ORDER.indexOf(selectedLevel) + 1

  // Unified permanent URL shared across all Privilège cards (client is remembered automatically)
  const targetUrl = `${baseUrl}/carte-fid`

  // Auto scroll-peek on the iPhone preview after it lands from the right:
  // smoothly scrolls down to show full scrollable content, then glides cleanly back up.
  // Immediately cancels if the user interacts with the phone viewport.
  useEffect(() => {
    if (typeof window === 'undefined' || previewScreen !== 'home') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const el = phoneScrollRef.current
    if (!el) return

    demoScrollAbortRef.current = false
    el.scrollTop = 0

    let rafId = 0
    let dwellTimer = 0
    let retryTimer = 0
    const cancel = () => {
      demoScrollAbortRef.current = true
      cancelAnimationFrame(rafId)
      window.clearTimeout(dwellTimer)
      window.clearTimeout(retryTimer)
    }

    el.addEventListener('wheel', cancel, { passive: true, once: true })
    el.addEventListener('touchstart', cancel, { passive: true, once: true })
    el.addEventListener('pointerdown', cancel, { passive: true, once: true })

    const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2

    const animateScroll = (from: number, to: number, duration: number, onDone?: () => void) => {
      const start = performance.now()
      const step = (now: number) => {
        if (demoScrollAbortRef.current) return
        const t = Math.max(0, Math.min(1, (now - start) / duration))
        el.scrollTop = from + (to - from) * easeInOutSine(t)
        if (t < 1) {
          rafId = requestAnimationFrame(step)
        } else if (onDone) {
          onDone()
        }
      }
      rafId = requestAnimationFrame(step)
    }

    const runPeek = (attemptsLeft: number) => {
      if (demoScrollAbortRef.current) return
      const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight)
      const targetScroll = Math.min(maxScroll, 320)
      if (targetScroll <= 40) {
        if (attemptsLeft > 0) {
          retryTimer = window.setTimeout(() => runPeek(attemptsLeft - 1), 180)
        }
        return
      }

      animateScroll(0, targetScroll, 1150, () => {
        if (demoScrollAbortRef.current) return
        dwellTimer = window.setTimeout(() => {
          animateScroll(el.scrollTop, 0, 1050)
        }, 280)
      })
    }

    // Wait for the phone slide-in from the right (160ms delay + 680ms duration = ~840ms)
    const startTimer = window.setTimeout(() => {
      runPeek(5)
    }, 860)

    return () => {
      cancel()
      window.clearTimeout(startTimer)
      el.removeEventListener('wheel', cancel)
      el.removeEventListener('touchstart', cancel)
      el.removeEventListener('pointerdown', cancel)
    }
  }, [previewScreen, selectedLevel])

  // Generate identical transparent pure-white PNG QR code directly on /images/qrbg.webp
  useEffect(() => {
    QRCode.toDataURL(targetUrl, {
      width: 520,
      margin: 1,
      color: {
        dark: '#FFFFFF',
        light: '#00000000',
      },
      errorCorrectionLevel: 'H',
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''))
  }, [targetUrl])

  const copyLink = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(targetUrl)
      setCopied(true)
      showIosToast('Lien Privilège copié ✓', 'success')
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const downloadQrCode = () => {
    if (!qrDataUrl) return
    const a = document.createElement('a')
    a.href = qrDataUrl
    a.download = 'QR-IZEM-Privilege.png'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print()
    }
  }

  return (
    <div style={{ minHeight: '100%', background: 'transparent' }}>
      {/* Apple frosted sticky header matching QR Codes Flotte */}
      <div
        style={{
          background: 'rgba(255, 255, 255, 0.82)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(0, 0, 0, 0.05)',
          padding: '14px clamp(16px,3vw,28px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          position: 'sticky',
          top: 0,
          zIndex: 40,
        }}
      >
        <div>
          <h1
            className="adm-text-unveil"
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: 18,
              fontWeight: 400,
              color: '#0F172A',
              margin: 0,
              letterSpacing: '-0.01em',
            }}
          >
            QR Code <span style={{ fontWeight: 800 }}>• interface mobile</span>
          </h1>
          <p className="adm-sub-unveil tnum" style={{ fontSize: 11.5, color: '#64748B', marginTop: 2, ...animDelay(70) }}>
            QR code unique pour toutes les cartes · Session client mémorisée et niveau affiché en direct
          </p>
        </div>

        <div className="adm-in-right" style={{ display: 'flex', alignItems: 'center', gap: 10, ...animDelay(50) }}>
          <a
            href={targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 active:scale-[0.97] transition-[background-color,transform] duration-150 shadow-2xs"
          >
            <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
            Ouvrir l&apos;écran client
          </a>
        </div>
      </div>

      {/* Main Content Area */}
      <div
        style={{
          maxWidth: 1400,
          margin: '0 auto',
          padding: 'clamp(16px, 2.5vw, 24px) clamp(16px, 3vw, 28px)',
        }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 xl:gap-6 items-start">
          {/* LEFT COLUMN: Rich staggered pop-out choreography */}
          <div className="lg:col-span-8 space-y-4">
            <div className="adm-in-left bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-7 shadow-xs space-y-5" style={animDelay(70)}>
              {/* Card Header: Left (Level Info & Status) · Right (Card Selector with card image) */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 pb-4.5 border-b border-slate-100">
                <div className="min-w-0">
                  <div className="adm-pop-out flex items-center gap-2 mb-1" style={animDelay(115)}>
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Carte #{levelIndex}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="text-[11px] font-mono font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md tnum">
                      {holder.thresholdLabel}
                    </span>
                  </div>

                  <h2 className="adm-text-unveil text-xl sm:text-2xl font-black text-slate-900 tracking-tight truncate m-0" style={animDelay(155)}>
                    Carte {def.name}
                  </h2>

                  <div className="adm-pop-out mt-2" style={animDelay(200)}>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      Aperçu mobile actif · {def.benefits.length} avantages
                    </span>
                  </div>
                </div>

                {/* Right: Card Selector Dropdown with card thumbnails */}
                <div
                  ref={cardDropdownRef}
                  style={animDelay(190)}
                  className="adm-pop-out relative z-30 shrink-0 self-start sm:self-center w-full sm:w-auto"
                >
                  <button
                    type="button"
                    onClick={() => setIsCardDropdownOpen(!isCardDropdownOpen)}
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-2xl bg-[#F8FAFC] border border-slate-200 hover:border-slate-400 shadow-2xs transition-all text-left w-full sm:w-72 cursor-pointer"
                    style={{
                      borderColor: isCardDropdownOpen ? '#0F172A' : undefined,
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="shrink-0">
                        <PrivilegeCard level={selectedLevel} variant="mini" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate leading-tight">
                          Carte {def.name}
                        </p>
                        <p className="text-[10.5px] text-slate-500 font-mono truncate tnum">
                          {holder.thresholdLabel}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 pl-1 text-slate-500 shrink-0">
                      <span className="text-[10.5px] font-semibold text-slate-700">
                        Changer
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          isCardDropdownOpen
                            ? 'rotate-180 text-slate-900'
                            : 'text-slate-400'
                        }`}
                      />
                    </div>
                  </button>

                  {isCardDropdownOpen && (
                    <div className="adm-in-down absolute top-[calc(100%+6px)] right-0 w-full sm:w-80 bg-white rounded-2xl border border-slate-200 shadow-xl p-1.5 z-50">
                      <div className="px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 mb-1">
                        Sélectionner une carte ({PRIVILEGE_LEVEL_ORDER.length})
                      </div>
                      <div className="space-y-1">
                        {PRIVILEGE_LEVEL_ORDER.map((lvl) => {
                          const lvlDef = liveLevels[lvl]
                          const lvlHolder = {
                            ...DEMO_CARD_HOLDERS[lvl],
                            thresholdLabel:
                              lvl === 'silver'
                                ? `${lvlDef.threshold} pts · Entrée`
                                : `${lvlDef.threshold} pts requis`,
                          }
                          const isSelected = lvl === selectedLevel

                          return (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => {
                                setSelectedLevel(lvl)
                                setIsCardDropdownOpen(false)
                              }}
                              className={`flex items-center justify-between w-full p-2 rounded-xl text-left transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-slate-900 text-white'
                                  : 'hover:bg-slate-50 text-slate-800'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="shrink-0">
                                  <PrivilegeCard level={lvl} variant="mini" />
                                </div>
                                <div className="min-w-0">
                                  <span className="text-xs font-bold truncate block leading-tight">
                                    Carte {lvlDef.name}
                                  </span>
                                  <span
                                    className={`text-[10px] font-mono block tnum ${
                                      isSelected ? 'text-white/70' : 'text-slate-400'
                                    }`}
                                  >
                                    {lvlHolder.thresholdLabel}
                                  </span>
                                </div>
                              </div>

                              <div className="text-right shrink-0 pl-2">
                                <span
                                  className={`text-[9.5px] font-semibold px-2 py-0.5 rounded-full tnum ${
                                    isSelected
                                      ? 'bg-white/20 text-white'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {lvlHolder.points} pts
                                </span>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* QR Code Row: Pop-out QR + staggered right-hand info */}
              <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-7 py-1">
                {/* Identical 245x245 square on qrbg.webp with pop-out arrival */}
                <div
                  className="adm-pop-out relative shrink-0 rounded-3xl shadow-xl overflow-hidden flex items-center justify-center select-none"
                  style={{
                    ...animDelay(200),
                    backgroundImage: "url('/images/qrbg.webp')",
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    width: 245,
                    height: 245,
                    boxShadow:
                      '0 16px 36px -10px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.06) inset',
                  }}
                >
                  {qrDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={qrDataUrl}
                      alt="QR Code IZEM MOTORS Privilège"
                      className="w-48 h-48 object-contain filter drop-shadow-[0_2px_12px_rgba(0,0,0,0.7)]"
                    />
                  ) : (
                    <div className="w-48 h-48 flex items-center justify-center text-white/40">
                      <QrIcon className="w-12 h-12 animate-pulse" />
                    </div>
                  )}
                </div>

                {/* Live Client & Permanent URL Block */}
                <div className="flex-1 min-w-0 space-y-3.5 text-center sm:text-left w-full">
                  <div className="adm-pop-out p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-left" style={animDelay(245)}>
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                      Profil de démonstration affiché
                    </span>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Award className="w-4 h-4 text-slate-700 shrink-0" />
                        <span className="text-base font-extrabold text-slate-900 truncate">
                          {holder.name}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-slate-700 bg-white border border-slate-200 px-2 py-0.5 rounded-full shrink-0 tnum">
                        {holder.points} pts
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 pt-1 border-t border-slate-200/60 m-0">
                      Points forts : {def.highlights.map((h) => h.label).join(' · ')}
                    </p>
                  </div>

                  {/* Unified Target URL with Copy Button */}
                  <div className="adm-pop-out space-y-1 text-left" style={animDelay(295)}>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Lien permanent encodé (commun aux 3 cartes)
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 p-2 bg-slate-100 rounded-xl border border-slate-200 text-xs font-mono text-slate-700 truncate select-all">
                        {targetUrl}
                      </div>
                      <button
                        type="button"
                        onClick={copyLink}
                        className="px-3 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors shadow-2xs shrink-0 flex items-center gap-1.5 cursor-pointer"
                      >
                        {copied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-slate-500" />
                        )}
                        <span>{copied ? 'Copié' : 'Copier'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Actions: Download & Print */}
                  <div className="adm-pop-out flex items-center gap-2 pt-1 flex-wrap justify-center sm:justify-start" style={animDelay(350)}>
                    <button
                      type="button"
                      onClick={downloadQrCode}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-600" />
                      Télécharger PNG
                    </button>
                    <button
                      type="button"
                      onClick={handlePrint}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 text-slate-600" />
                      Imprimer le badge
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Subtle Emerald Information Banner matching QR Codes Flotte */}
            <div className="adm-pop-out bg-emerald-50/70 rounded-3xl border border-emerald-200/80 p-3.5 flex items-start gap-3" style={animDelay(390)}>
              <div className="w-7 h-7 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <div className="text-xs text-slate-700 space-y-0.5">
                <h4 className="font-bold text-emerald-950 text-xs sm:text-sm">
                  QR Code Unique &amp; Connexion Mémorisée
                </h4>
                <p className="leading-relaxed">
                  Toutes les cartes utilisent le même QR code vers <strong>/carte-fid</strong>. Lors de la première connexion, le client reste connecté automatiquement sur son téléphone : chaque scan ouvre directement son espace avec son niveau réel.
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: PURE CSS IPHONE 15 CHASSIS (slides/pops in from Right -> Left) */}
          <div className="lg:col-span-4 flex flex-col items-center lg:items-start justify-start">
            <div className="w-full max-w-[260px] space-y-2.5">
              {/* Top header above phone */}
              <div className="adm-in-right flex items-center justify-between gap-2 px-1" style={animDelay(110)}>
                <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500">
                  Aperçu Smartphone
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                    title={previewTheme === 'dark' ? 'Passer l’aperçu en mode clair' : 'Passer l’aperçu en mode sombre'}
                    aria-label={previewTheme === 'dark' ? 'Mode clair' : 'Mode sombre'}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${
                      previewTheme === 'dark'
                        ? 'bg-[#131416] text-white border-slate-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {previewTheme === 'dark' ? (
                      <>
                        <Moon className="w-2.5 h-2.5 text-[#38BDD0]" />
                        Sombre
                      </>
                    ) : (
                      <>
                        <Sun className="w-2.5 h-2.5 text-amber-500" />
                        Clair
                      </>
                    )}
                  </button>
                  <a
                    href={targetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10.5px] font-bold text-slate-700 hover:text-slate-900 inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* Screen mode switcher (Apple iOS segmented control) */}
              <div className="adm-in-right admin-segmented-track w-full !grid grid-cols-2" style={animDelay(145)}>
                <button
                  type="button"
                  onClick={() => setPreviewScreen('home')}
                  className={`text-[11px] py-1.5 rounded-[11px] font-semibold transition-all duration-150 cursor-pointer ${
                    previewScreen === 'home'
                      ? 'admin-segmented-active'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Accueil ({def.name})
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewScreen('login')}
                  className={`text-[11px] py-1.5 rounded-[11px] font-semibold transition-all duration-150 cursor-pointer ${
                    previewScreen === 'login'
                      ? 'admin-segmented-active'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Connexion
                </button>
              </div>

              {/* Pure CSS iPhone Chassis entering from the right side into its place */}
              <div
                className="adm-phone-in relative mx-auto select-none"
                style={{
                  ...animDelay(160),
                  width: PHONE_DISPLAY_WIDTH,
                  height: PHONE_DISPLAY_HEIGHT,
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: 414,
                    height: 868,
                    transform: `scale(${PHONE_SCALE})`,
                    transformOrigin: 'top left',
                    WebkitBackfaceVisibility: 'hidden',
                    backfaceVisibility: 'hidden',
                    borderRadius: 55,
                    padding: 12,
                    background: '#16191E',
                    boxShadow: `
                      0 0 0 1px rgba(255, 255, 255, 0.12) inset,
                      0 1px 0 0 rgba(255, 255, 255, 0.25) inset,
                      0 24px 48px -12px rgba(0, 0, 0, 0.32),
                      0 8px 16px -4px rgba(0, 0, 0, 0.15)
                    `,
                  }}
                >
                  {/* Physical Hardware Buttons */}
                  <div
                    style={{
                      position: 'absolute',
                      left: -3.5,
                      top: 115,
                      width: 3.5,
                      height: 28,
                      background: '#2B2F38',
                      borderTopLeftRadius: 3,
                      borderBottomLeftRadius: 3,
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      left: -3.5,
                      top: 158,
                      width: 3.5,
                      height: 52,
                      background: '#2B2F38',
                      borderTopLeftRadius: 3,
                      borderBottomLeftRadius: 3,
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      left: -3.5,
                      top: 222,
                      width: 3.5,
                      height: 52,
                      background: '#2B2F38',
                      borderTopLeftRadius: 3,
                      borderBottomLeftRadius: 3,
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      right: -3.5,
                      top: 175,
                      width: 3.5,
                      height: 75,
                      background: '#2B2F38',
                      borderTopRightRadius: 3,
                      borderBottomRightRadius: 3,
                    }}
                  />

                  {/* Screen Container (390x844 real viewport) */}
                  <div
                    style={{
                      position: 'relative',
                      width: 390,
                      height: 844,
                      borderRadius: 43,
                      overflow: 'hidden',
                      isolation: 'isolate',
                      background: previewTheme === 'dark' ? '#131416' : '#F7F6F2',
                      boxShadow: '0 0 0 1px rgba(255, 255, 255, 0.08) inset',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    {/* Dynamic Island + iOS Status Bar */}
                    <div
                      className={`relative z-30 h-12 px-7 pt-2 flex items-center justify-between backdrop-blur-xs shrink-0 transition-colors ${
                        previewTheme === 'dark'
                          ? 'bg-[#131416]/90'
                          : 'bg-[#F7F6F2]/90'
                      }`}
                    >
                      <span
                        className={`text-[14px] font-bold tnum ${
                          previewTheme === 'dark' ? 'text-[#F3F4F6]' : 'text-[#111827]'
                        }`}
                      >
                        9:41
                      </span>
                      <div
                        aria-hidden="true"
                        className="w-[108px] h-[28px] rounded-full bg-[#0B0C0F] ring-1 ring-white/10"
                      />
                      <div className="flex items-center gap-1.5" aria-hidden="true">
                        <span
                          className={`w-3.5 h-2 rounded-xs ${
                            previewTheme === 'dark' ? 'bg-[#F3F4F6]' : 'bg-[#111827]'
                          }`}
                        />
                        <span
                          className={`w-5 h-2.5 rounded-xs border p-[1.5px] flex ${
                            previewTheme === 'dark' ? 'border-[#F3F4F6]' : 'border-[#111827]'
                          }`}
                        >
                          <span
                            className={`w-full h-full rounded-[1px] ${
                              previewTheme === 'dark' ? 'bg-[#F3F4F6]' : 'bg-[#111827]'
                            }`}
                          />
                        </span>
                      </div>
                    </div>

                    {/* Interactive Scrollable Client App Preview */}
                    <div
                      ref={phoneScrollRef}
                      data-testid="phone-preview-scroll"
                      className="relative flex-1 overflow-y-auto overflow-x-hidden"
                    >
                      <PrivilegeClientView
                        initialThemeLevel={selectedLevel}
                        isMockup
                        mockupScreen={previewScreen}
                        forceTheme={previewTheme}
                        onMockupScreenChange={setPreviewScreen}
                      />
                    </div>

                    {/* Home Indicator Bar */}
                    <div
                      className={`py-2 flex justify-center shrink-0 transition-colors ${
                        previewTheme === 'dark' ? 'bg-[#131416]' : 'bg-[#F7F6F2]'
                      }`}
                    >
                      <span
                        className={`w-32 h-1 rounded-full ${
                          previewTheme === 'dark' ? 'bg-white/75' : 'bg-[#111827]/80'
                        }`}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function AdminInterfaceClientPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#6B7280]">Chargement…</div>}>
      <InterfaceClientContent />
    </Suspense>
  )
}
