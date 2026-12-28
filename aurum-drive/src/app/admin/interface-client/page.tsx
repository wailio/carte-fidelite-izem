'use client'

import React, { Suspense, useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import QRCode from 'qrcode'
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Printer,
  Smartphone,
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

const PHONE_W = 414
const PHONE_H = 868
const PHONE_SCALE = 0.603
const FRAME_W = Math.round(PHONE_W * PHONE_SCALE)
const FRAME_H = Math.round(PHONE_H * PHONE_SCALE)

function InterfaceClientContent() {
  const searchParams = useSearchParams()
  const initialParam = searchParams.get('niveau')
  const [selectedLevel, setSelectedLevel] = useState<PrivilegeLevel>(
    isPrivilegeLevel(initialParam) ? initialParam : 'gold'
  )
  const [previewScreen, setPreviewScreen] = useState<'home' | 'login'>('home')
  const [origin, setOrigin] = useState('https://izem.autos')
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [copied, setCopied] = useState(false)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.origin) {
      setOrigin(window.location.origin)
    }
  }, [])

  useEffect(() => {
    const param = searchParams.get('niveau')
    if (isPrivilegeLevel(param)) {
      setSelectedLevel(param)
    }
  }, [searchParams])

  const def = PRIVILEGE_LEVELS[selectedLevel]
  const qrTargetUrl = `${origin}/privilege?niveau=${selectedLevel}`

  useEffect(() => {
    QRCode.toDataURL(qrTargetUrl, {
      width: 480,
      margin: 1,
      color: {
        dark: '#FFFFFF',
        light: '#00000000',
      },
      errorCorrectionLevel: 'M',
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''))
  }, [qrTargetUrl])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(qrTargetUrl)
      setCopied(true)
      showIosToast(`Lien Carte ${def.name} copié`, 'success')
      setTimeout(() => setCopied(false), 1800)
    } catch {
      showIosToast('Copie impossible sur ce navigateur', 'error')
    }
  }

  const handleDownloadPng = useCallback(async () => {
    if (!qrDataUrl || downloading) return
    setDownloading(true)
    try {
      const size = 900
      const canvas = document.createElement('canvas')
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      // Background image /images/qrbg.webp with dark fallback
      ctx.fillStyle = '#0D1117'
      ctx.fillRect(0, 0, size, size)

      await new Promise<void>((resolve) => {
        const bgImg = new Image()
        bgImg.crossOrigin = 'anonymous'
        bgImg.onload = () => {
          ctx.drawImage(bgImg, 0, 0, size, size)
          resolve()
        }
        bgImg.onerror = () => resolve()
        bgImg.src = '/images/qrbg.webp'
      })

      await new Promise<void>((resolve) => {
        const qrImg = new Image()
        qrImg.onload = () => {
          const qrSize = 540
          const offset = (size - qrSize) / 2
          ctx.drawImage(qrImg, offset, offset - 18, qrSize, qrSize)
          resolve()
        }
        qrImg.onerror = () => resolve()
        qrImg.src = qrDataUrl
      })

      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
      ctx.font = 'bold 28px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(`IZEM MOTORS PRIVILÈGE · ${def.upperName}`, size / 2, size - 68)

      const link = document.createElement('a')
      link.download = `qr-izem-privilege-${selectedLevel}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
      showIosToast(`Badge QR ${def.name} téléchargé`, 'success')
    } catch {
      showIosToast('Erreur lors du téléchargement du PNG', 'error')
    } finally {
      setDownloading(false)
    }
  }, [qrDataUrl, downloading, def.name, def.upperName, selectedLevel])

  const handlePrint = () => {
    if (!qrDataUrl) return
    const win = window.open('', '_blank', 'width=520,height=640')
    if (!win) {
      window.print()
      return
    }
    win.document.write(`
      <!doctype html>
      <html lang="fr">
        <head>
          <meta charset="utf-8" />
          <title>Badge QR · Carte ${def.name}</title>
          <style>
            body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; background: #fff; }
            .badge { width: 320px; border-radius: 28px; overflow: hidden; border: 1px solid #e5e7eb; padding: 28px; text-align: center; background: #0f1318; color: #fff; }
            .badge img.qr { width: 220px; height: 220px; margin: 16px auto; display: block; }
            .sub { font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; opacity: 0.7; }
            .tier { font-size: 20px; font-weight: 800; letter-spacing: 0.08em; margin-top: 6px; color: ${def.colors.cardBackAccent}; }
            .url { font-size: 11px; opacity: 0.65; word-break: break-all; margin-top: 12px; }
          </style>
        </head>
        <body>
          <div class="badge">
            <div class="sub">IZEM MOTORS · AÉROPORT D'ALGER</div>
            <div class="tier">CARTE ${def.upperName}</div>
            <img class="qr" src="${qrDataUrl}" alt="QR Code Privilège" />
            <div style="font-size:12px;opacity:0.9;">Scannez pour accéder à votre espace Privilège</div>
            <div class="url">${qrTargetUrl}</div>
          </div>
          <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
        </body>
      </html>
    `)
    win.document.close()
  }

  return (
    <div className="min-h-screen pb-14">
      {/* Sticky Frosted Header matching /admin/qr/[id] */}
      <header className="sticky top-0 z-20 px-4 sm:px-8 h-16 flex items-center justify-between gap-3 bg-[#F5F5F7]/85 backdrop-blur-md border-b border-black/[0.04]">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/admin/dashboard"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-black/[0.06] text-[12px] font-semibold text-[#1D1D1F] hover:bg-black/[0.03] transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Tableau de bord</span>
          </Link>
          <h1 className="text-[16px] sm:text-[18px] font-bold text-[#1D1D1F] tracking-tight truncate">
            QR Code • interface mobile
          </h1>
        </div>

        <span
          className="inline-flex items-center px-3 py-1 rounded-full text-[11.5px] font-bold shrink-0"
          style={{
            backgroundColor: def.colors.badgeBg,
            color: def.colors.badgeText,
            border: `1px solid ${def.colors.badgeBorder}`,
          }}
        >
          Carte {def.name}
        </span>
      </header>

      <div className="px-4 sm:px-8 pt-6 max-w-[1340px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT 8 COLS: QR Poster Card + Tier Switcher + Actions */}
          <div className="lg:col-span-8 admin-card p-5 sm:p-8 space-y-6">
            {/* Level Selector Tabs & Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <PrivilegeCard level={selectedLevel} variant="mini" />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                    QR Code par niveau de carte
                  </p>
                  <p className="text-[14px] font-semibold text-[#1D1D1F] mt-0.5">
                    Adaptez le thème d&apos;accueil scanné par le client
                  </p>
                </div>
              </div>

              <div
                role="tablist"
                aria-label="Choisir le niveau de carte Privilège"
                className="adm-tab-bar self-start sm:self-auto flex items-center gap-1"
              >
                {PRIVILEGE_LEVEL_ORDER.map((lvl) => {
                  const lvlDef = PRIVILEGE_LEVELS[lvl]
                  const active = selectedLevel === lvl
                  return (
                    <button
                      key={lvl}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedLevel(lvl)}
                      className={`adm-tab !inline-flex items-center gap-1.5 !px-3 cursor-pointer ${
                        active ? 'adm-tab-active' : ''
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: lvlDef.colors.donutHex }}
                      />
                      <span>{lvlDef.name}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Center QR Badge Stage matching /admin/qr/[id] */}
            <div className="rounded-[24px] bg-[#F5F5F7] border border-black/[0.04] p-6 sm:p-10 flex flex-col items-center justify-center text-center">
              <div className="relative w-[245px] h-[245px] rounded-[28px] overflow-hidden shadow-[0_20px_44px_-12px_rgba(15,23,42,0.38)] bg-[#0F1318] flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/qrbg.webp"
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover opacity-90"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0"
                  style={{
                    background: `radial-gradient(circle at 50% 45%, ${def.colors.haloRgba}, rgba(10, 12, 16, 0.55) 75%)`,
                  }}
                />
                <div className="relative z-10 flex flex-col items-center">
                  {qrDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={qrDataUrl}
                      alt={`QR Code IZEM MOTORS Privilège ${def.name}`}
                      className="w-[174px] h-[174px] select-none"
                    />
                  ) : (
                    <div className="w-[174px] h-[174px] rounded-2xl bg-white/10 animate-pulse" />
                  )}
                </div>
              </div>

              <div className="mt-5 space-y-1.5 max-w-[440px]">
                <span
                  className="inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-bold"
                  style={{
                    backgroundColor: def.colors.badgeBg,
                    color: def.colors.badgeText,
                    border: `1px solid ${def.colors.badgeBorder}`,
                  }}
                >
                  Thème {def.upperName} · QR Code Privilège
                </span>
                <p className="text-[12.5px] font-mono text-[#4B5563] break-all pt-1">
                  {qrTargetUrl}
                </p>
              </div>
            </div>

            {/* Action Buttons matching QR Codes Flotte */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#111827] text-white text-[13px] font-semibold hover:bg-[#1F2937] active:scale-[0.97] transition-transform cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  {copied ? 'Lien copié' : 'Copier le lien'}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={!qrDataUrl || downloading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5F5F7] hover:bg-black/[0.06] text-[#111827] text-[13px] font-semibold active:scale-[0.97] transition-transform cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  Télécharger PNG
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  disabled={!qrDataUrl}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5F5F7] hover:bg-black/[0.06] text-[#111827] text-[13px] font-semibold active:scale-[0.97] transition-transform cursor-pointer disabled:opacity-50"
                >
                  <Printer className="w-4 h-4" />
                  Imprimer le badge
                </button>
              </div>

              <a
                href={`/privilege?niveau=${selectedLevel}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-black/10 bg-white hover:bg-[#FAFAFC] text-[13px] font-semibold text-[#0B7584] transition-colors"
              >
                Ouvrir l&apos;écran client
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* RIGHT 4 COLS: Pure CSS iPhone 15 Chassis Live Preview */}
          <div className="lg:col-span-4 flex flex-col items-center gap-3.5">
            <div className="w-full max-w-[290px] flex items-center justify-between gap-2 px-1">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#4B5563] whitespace-nowrap">
                <Smartphone className="w-3.5 h-3.5 text-[#0B7584] shrink-0" />
                Aperçu en direct
              </span>

              <div className="adm-tab-bar !flex items-center shrink-0">
                <button
                  type="button"
                  onClick={() => setPreviewScreen('home')}
                  className={`adm-tab !text-[11px] !px-2.5 !py-1 whitespace-nowrap cursor-pointer ${
                    previewScreen === 'home' ? 'adm-tab-active' : ''
                  }`}
                >
                  Accueil
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewScreen('login')}
                  className={`adm-tab !text-[11px] !px-2.5 !py-1 whitespace-nowrap cursor-pointer ${
                    previewScreen === 'login' ? 'adm-tab-active' : ''
                  }`}
                >
                  Connexion
                </button>
              </div>
            </div>

            {/* Scaled iPhone 15 Frame matching /admin/qr/[id] */}
            <div
              className="relative select-none"
              style={{ width: FRAME_W, height: FRAME_H }}
            >
              <div
                className="origin-top-left rounded-[54px] bg-[#16181D] p-[12px] shadow-[0_28px_60px_-14px_rgba(15,23,42,0.45),0_0_0_2px_rgba(255,255,255,0.12)_inset]"
                style={{
                  width: PHONE_W,
                  height: PHONE_H,
                  transform: `scale(${PHONE_SCALE})`,
                }}
              >
                {/* Inner Screen */}
                <div className="relative w-full h-full rounded-[44px] bg-[#F7F6F2] overflow-hidden flex flex-col">
                  {/* Dynamic Island + iOS Status Bar */}
                  <div className="relative z-30 h-12 px-7 pt-2 flex items-center justify-between bg-[#F7F6F2]/90 backdrop-blur-xs shrink-0">
                    <span className="text-[14px] font-bold text-[#111827] tnum">
                      9:41
                    </span>
                    <div
                      aria-hidden="true"
                      className="w-[108px] h-[28px] rounded-full bg-[#0B0C0F]"
                    />
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      <span className="w-3.5 h-2 rounded-xs bg-[#111827]" />
                      <span className="w-5 h-2.5 rounded-xs border border-[#111827] p-[1.5px] flex">
                        <span className="w-full h-full bg-[#111827] rounded-[1px]" />
                      </span>
                    </div>
                  </div>

                  {/* Interactive Scrollable Client App Preview */}
                  <div className="relative flex-1 overflow-y-auto overflow-x-hidden">
                    <PrivilegeClientView
                      initialThemeLevel={selectedLevel}
                      isMockup
                      mockupScreen={previewScreen}
                      onMockupScreenChange={setPreviewScreen}
                    />
                  </div>

                  {/* Home Indicator Bar */}
                  <div className="py-2 flex justify-center bg-[#F7F6F2] shrink-0">
                    <span className="w-32 h-1 rounded-full bg-[#111827]/80" />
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
