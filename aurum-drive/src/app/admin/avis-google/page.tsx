'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Check, ExternalLink, RefreshCw, Search, Star, X } from 'lucide-react'
import { MetallicLionEmblem } from '@/components/privilege/PrivilegeCard'
import { PRIVILEGE_LEVELS } from '@/lib/privilege-config'
import type {
  GoogleReviewClickClientSummary,
  GoogleReviewClickItem,
  GoogleReviewClicksResponse,
} from '@/lib/privilege-repo'
import { readAdminCache, writeAdminCache } from '@/lib/admin-cache'
import { animDelay, rowStagger, useDelayedLoading } from '@/components/admin/AdminMotion'

function formatExactTimestampFr(iso: string) {
  try {
    const d = new Date(iso)
    return {
      date: d.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      time: d.toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    }
  } catch {
    return { date: iso, time: '' }
  }
}

const CLICK_STATUS_BADGE: Record<
  GoogleReviewClickItem['status'],
  { label: string; bg: string; text: string; border: string }
> = {
  clicked: {
    label: 'Lien ouvert',
    bg: '#FEF7E6',
    text: '#926717',
    border: '#EBD39D',
  },
  declared_published: {
    label: 'Déclaré publié',
    bg: '#ECFDF5',
    text: '#047857',
    border: '#A7F3D0',
  },
  private_feedback: {
    label: 'Retour privé',
    bg: '#F1F5F9',
    text: '#475569',
    border: '#E2E8F0',
  },
}

export default function AdminGoogleClicksHiddenPage() {
  const cached = readAdminCache<GoogleReviewClicksResponse>('google-clicks')
  const [clicks, setClicks] = useState<GoogleReviewClickItem[]>(() => cached?.clicks ?? [])
  const [clients, setClients] = useState<GoogleReviewClickClientSummary[]>(() => cached?.clients ?? [])
  const [loading, setLoading] = useState(() => !cached)
  const [refreshing, setRefreshing] = useState(false)
  const [motionKey, setMotionKey] = useState(0)
  const [search, setSearch] = useState('')
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null)
  const showDelayedSkeleton = useDelayedLoading(loading && clicks.length === 0, 260)

  const loadData = useCallback(async (silent = false) => {
    const hasCache = readAdminCache<GoogleReviewClicksResponse>('google-clicks') !== null
    if (!silent && !hasCache) setLoading(true)
    try {
      const res = await fetch('/api/admin/privilege/google-clicks?t=' + Date.now(), {
        cache: 'no-store',
      })
      if (res.ok) {
        const data = (await res.json()) as GoogleReviewClicksResponse
        writeAdminCache('google-clicks', data)
        setClicks(Array.isArray(data.clicks) ? data.clicks : [])
        setClients(Array.isArray(data.clients) ? data.clients : [])
      }
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadData(false)
  }, [loadData])

  const handleRefresh = () => {
    setRefreshing(true)
    setMotionKey((k) => k + 1)
    loadData(true)
  }

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return clients
    return clients.filter((c) =>
      `${c.fullName} ${c.memberNumber} ${c.username}`.toLowerCase().includes(q)
    )
  }, [clients, search])

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) ?? null,
    [clients, selectedClientId]
  )

  const displayedClicks = useMemo(() => {
    if (selectedClientId) {
      return clicks.filter((c) => c.clientId === selectedClientId)
    }
    const q = search.trim().toLowerCase()
    if (!q) return clicks
    return clicks.filter((c) =>
      `${c.clientName} ${c.memberNumber} ${c.detail}`.toLowerCase().includes(q)
    )
  }, [clicks, selectedClientId, search])

  return (
    <div style={{ minHeight: '100%', background: 'transparent' }}>
      <style>{`
        .gc-card {
          background: #FFFFFF;
          border: 1px solid rgba(0, 0, 0, 0.06);
          border-radius: 22px;
          box-shadow:
            0 1px 2px rgba(15, 23, 42, 0.02),
            0 4px 16px -2px rgba(15, 23, 42, 0.04);
        }
        .tnum { font-variant-numeric: tabular-nums; }
      `}</style>

      {/* Sticky Frosted Header */}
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
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/admin/dashboard"
            className="adm-in-left inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B7584] bg-[#0B7584]/10 hover:bg-[#0B7584]/15 px-3 py-1.5 rounded-full transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Tableau de bord</span>
          </Link>
          <span className="text-slate-300 hidden sm:inline">·</span>
          <div className="min-w-0">
            <h1 className="adm-text-unveil text-[17px] sm:text-[18px] font-normal text-[#0F172A] tracking-[-0.01em] truncate m-0">
              Clics Avis Google <span className="font-extrabold">• Horodatage</span>
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          title="Actualiser"
          aria-label="Actualiser les clics"
          style={animDelay(40)}
          className="adm-in-right w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900 active:scale-95 transition-[color,transform] cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Main Content: Left Wide Clicks Table + Right Narrower Client List w/ Search */}
      <div
        className="max-w-[1440px] mx-auto"
        style={{ padding: 'clamp(16px,2.5vw,24px) clamp(16px,3vw,28px)' }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT TABLE (wider): All click timestamps */}
          <section
            aria-label="Historique des clics Avis Google"
            style={animDelay(90)}
            className="lg:col-span-8 gc-card adm-in-left overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-black/[0.05] flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h2 className="adm-text-unveil text-[15px] font-bold text-[#0F172A] m-0" style={animDelay(140)}>
                  {selectedClient
                    ? `Clics de ${selectedClient.fullName}`
                    : 'Tous les clics enregistrés'}
                  <span className="ml-2 text-xs font-semibold text-slate-400 tnum">
                    ({displayedClicks.length})
                  </span>
                </h2>
                <p className="adm-sub-unveil text-[12px] text-slate-500 mt-0.5 mb-0" style={animDelay(190)}>
                  Comparez l&apos;heure exacte d&apos;ouverture avec l&apos;heure d&apos;un avis reçu sur Google Maps.
                </p>
              </div>

              {selectedClient && (
                <button
                  type="button"
                  onClick={() => setSelectedClientId(null)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Voir tous les clics
                </button>
              )}
            </div>

            {loading && clicks.length === 0 ? (
              <div className="p-5 space-y-2.5 min-h-[220px]">
                {showDelayedSkeleton &&
                  [1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-12 rounded-xl bg-slate-100/70 border border-black/[0.03]" />
                  ))}
              </div>
            ) : displayedClicks.length === 0 ? (
              <div className="py-14 px-6 text-center">
                <Star className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700 m-0">
                  Aucun clic enregistré
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  {selectedClient
                    ? `${selectedClient.fullName} n'a pas encore ouvert le lien Avis Google.`
                    : "Les ouvertures du lien Avis Google depuis l'espace client apparaîtront ici avec leur heure exacte."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[10.5px] font-bold uppercase tracking-[0.07em] text-slate-400">
                      <th className="py-3 pl-5 pr-3">Date &amp; heure exacte</th>
                      <th className="py-3 px-3">Client</th>
                      <th className="py-3 px-3">Statut</th>
                      <th className="py-3 pl-3 pr-5">Détail saisi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {displayedClicks.map((click, idx) => {
                      const dt = formatExactTimestampFr(click.createdAt)
                      const badge = CLICK_STATUS_BADGE[click.status]
                      return (
                        <tr
                          key={`${click.id}-${selectedClientId ?? 'all'}-${motionKey}`}
                          style={rowStagger(idx, 150)}
                          className="adm-row-in hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3 pl-5 pr-3 whitespace-nowrap tnum">
                            <div className="text-[13px] font-bold text-slate-900">
                              {dt.time}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {dt.date}
                            </div>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                click.clientId && setSelectedClientId(click.clientId)
                              }
                              className="inline-flex items-center gap-2.5 text-left cursor-pointer group"
                            >
                              <MetallicLionEmblem
                                level={click.level}
                                width={26}
                                height={15}
                                surface="light"
                              />
                              <div>
                                <div className="text-[13px] font-semibold text-slate-900 group-hover:text-[#0B7584]">
                                  {click.clientName}
                                </div>
                                <div className="text-[10.5px] font-mono text-slate-400">
                                  {click.memberNumber}
                                </div>
                              </div>
                            </button>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
                              style={{
                                backgroundColor: badge.bg,
                                color: badge.text,
                                borderColor: badge.border,
                              }}
                            >
                              {click.status === 'declared_published' ? (
                                <Check className="w-3 h-3" />
                              ) : (
                                <ExternalLink className="w-3 h-3" />
                              )}
                              {badge.label}
                            </span>
                          </td>
                          <td className="py-3 pl-3 pr-5 text-[12px] text-slate-600 max-w-[320px]">
                            <div className="font-medium text-slate-800">
                              {click.summary}
                            </div>
                            {click.detail && (
                              <div className="text-[11.5px] text-slate-500 truncate mt-0.5">
                                {click.detail}
                              </div>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* RIGHT TABLE (narrower): Search + Client Names list */}
          <aside
            aria-label="Filtrer par client"
            style={animDelay(130)}
            className="lg:col-span-4 gc-card adm-in-right overflow-hidden"
          >
            <div className="p-4 border-b border-black/[0.05] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[14px] font-bold text-[#0F172A] m-0">
                  Clients ({filteredClients.length})
                </h2>
                {selectedClientId && (
                  <button
                    type="button"
                    onClick={() => setSelectedClientId(null)}
                    className="text-[11.5px] font-semibold text-[#0B7584] hover:underline cursor-pointer"
                  >
                    Tout afficher
                  </button>
                )}
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher un client…"
                  className="w-full bg-[#F5F5F7] border border-black/[0.06] rounded-full pl-8 pr-8 py-1.5 text-[12.5px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-slate-900"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Effacer"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100">
              {filteredClients.length === 0 ? (
                <p className="py-8 px-4 text-center text-xs text-slate-400">
                  Aucun client trouvé.
                </p>
              ) : (
                filteredClients.map((client, idx) => {
                  const isSelected = selectedClientId === client.id
                  const lvlDef = PRIVILEGE_LEVELS[client.level]
                  return (
                    <button
                      key={`${client.id}-${motionKey}`}
                      type="button"
                      onClick={() =>
                        setSelectedClientId(isSelected ? null : client.id)
                      }
                      style={rowStagger(idx, 180)}
                      className={`adm-row-in w-full px-4 py-2.5 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#EBF8FB] text-[#0F172A]'
                          : 'hover:bg-slate-50 text-slate-900'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: lvlDef.colors.donutHex }}
                        />
                        <div className="min-w-0">
                          <div
                            className={`text-[13px] font-semibold truncate ${
                              isSelected ? 'text-[#0B7584]' : 'text-slate-900'
                            }`}
                          >
                            {client.fullName}
                          </div>
                          <div className="text-[10.5px] font-mono truncate text-slate-400">
                            {client.memberNumber} · @{client.username}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold tnum shrink-0 ${
                          isSelected
                            ? 'bg-[#0B7584] text-white'
                            : client.clickCount > 0
                              ? 'bg-[#EBF8FB] text-[#0B7584]'
                              : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {client.clickCount}
                      </span>
                    </button>
                  )
                })
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
