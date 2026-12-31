'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  ArrowUpRight,
  Search,
  RefreshCw,
  History,
  Award,
  PlusCircle,
  KeyRound,
  UserPlus,
  Car,
  X,
} from 'lucide-react'
import { MetallicLionEmblem } from '@/components/privilege/PrivilegeCard'
import { PRIVILEGE_LEVELS, PrivilegeLevel } from '@/lib/privilege-config'
import type { PrivilegeActivityRecord } from '@/lib/privilege-repo'
import { readAdminCache, writeAdminCache } from '@/lib/admin-cache'
import { AnimatedNumber, animDelay, rowStagger, useDelayedLoading } from '@/components/admin/AdminMotion'

type Timeline = 'semaine' | 'mois' | 'tout'
type CategoryFilter = 'tous' | 'points' | 'niveaux'

const ACTION_META: Record<
  PrivilegeActivityRecord['actionType'],
  { label: string; bg: string; text: string; border: string }
> = {
  client_created: {
    label: 'Nouveau membre',
    bg: '#ECFDF5',
    text: '#047857',
    border: '#A7F3D0',
  },
  client_updated: {
    label: 'Fiche modifiée',
    bg: '#F1F5F9',
    text: '#475569',
    border: '#E2E8F0',
  },
  client_account_updated: {
    label: 'Compte client',
    bg: '#F0F9FF',
    text: '#0369A1',
    border: '#BAE6FD',
  },
  google_review: {
    label: 'Avis Google',
    bg: '#FEF3C7',
    text: '#92400E',
    border: '#FDE68A',
  },
  rental_added: {
    label: 'Location ajoutée',
    bg: '#EFF6FF',
    text: '#1D4ED8',
    border: '#BFDBFE',
  },
  points_adjusted: {
    label: 'Ajustement points',
    bg: '#FEF7E6',
    text: '#926717',
    border: '#EBD39D',
  },
  points_edited: {
    label: 'Écriture modifiée',
    bg: '#FEF7E6',
    text: '#926717',
    border: '#EBD39D',
  },
  points_deleted: {
    label: 'Écriture retirée',
    bg: '#FEF2F2',
    text: '#B91C1C',
    border: '#FECACA',
  },
  level_upgraded_auto: {
    label: 'Passage niveau',
    bg: '#ECFDF5',
    text: '#047857',
    border: '#A7F3D0',
  },
  level_changed_manual: {
    label: 'Carte changée',
    bg: '#EBF8FB',
    text: '#0A5E6C',
    border: '#B3DFE8',
  },
  password_reset: {
    label: 'Mot de passe',
    bg: '#F1F5F9',
    text: '#475569',
    border: '#E2E8F0',
  },
  client_deleted: {
    label: 'Membre supprimé',
    bg: '#FEF2F2',
    text: '#B91C1C',
    border: '#FECACA',
  },
}

function formatDateTimeFr(iso: string) {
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
      }),
    }
  } catch {
    return { date: iso, time: '' }
  }
}

export default function AdminPrivilegeActivityPage() {
  const router = useRouter()
  const [entries, setEntries] = useState<PrivilegeActivityRecord[]>(
    () => readAdminCache<PrivilegeActivityRecord[]>('activity') ?? []
  )
  const [loading, setLoading] = useState(
    () => readAdminCache<PrivilegeActivityRecord[]>('activity') === null
  )
  const [refreshing, setRefreshing] = useState(false)
  const [motionKey, setMotionKey] = useState(0)
  const showDelayedSkeleton = useDelayedLoading(loading && entries.length === 0, 260)
  const [timeline, setTimeline] = useState<Timeline>('tout')
  const [category, setCategory] = useState<CategoryFilter>('tous')
  const [levelFilter, setLevelFilter] = useState<'all' | PrivilegeLevel>('all')
  const [search, setSearch] = useState('')

  const loadJournal = useCallback(async (silent = false) => {
    const hasCache = readAdminCache<PrivilegeActivityRecord[]>('activity') !== null
    if (!silent && !hasCache) setLoading(true)
    try {
      const res = await fetch('/api/admin/privilege/activity?limit=500&t=' + Date.now(), {
        cache: 'no-store',
      })
      if (res.ok) {
        const data = await res.json()
        const nextEntries = Array.isArray(data.entries) ? data.entries : []
        writeAdminCache('activity', nextEntries)
        setEntries(nextEntries)
      }
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadJournal(false)
  }, [loadJournal])

  const handleRefresh = () => {
    setRefreshing(true)
    setMotionKey((k) => k + 1)
    loadJournal(true)
  }

  const filtered = useMemo(() => {
    const now = new Date()
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const q = search.trim().toLowerCase()

    return entries.filter((entry) => {
      if (timeline === 'semaine' && new Date(entry.createdAt) < weekAgo) return false
      if (timeline === 'mois' && new Date(entry.createdAt) < monthStart) return false

      if (levelFilter !== 'all' && entry.level !== levelFilter) return false

      if (
        category === 'points' &&
        !['points_adjusted', 'points_edited', 'rental_added'].includes(entry.actionType)
      ) {
        return false
      }
      if (category === 'niveaux' && entry.actionType !== 'level_upgraded_auto') {
        return false
      }

      if (q) {
        const hay = `${entry.clientName} ${entry.memberNumber} ${entry.summary} ${entry.detail} ${entry.adminUsername}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [entries, timeline, category, levelFilter, search])

  const metrics = useMemo(() => {
    let added = 0
    let deducted = 0
    let upgrades = 0
    let rentals = 0
    for (const e of filtered) {
      if (typeof e.pointsDelta === 'number') {
        if (e.pointsDelta > 0) added += e.pointsDelta
        else if (e.pointsDelta < 0) deducted += Math.abs(e.pointsDelta)
      }
      if (e.actionType === 'level_upgraded_auto' || e.actionType === 'level_changed_manual') {
        upgrades += 1
      }
      if (e.actionType === 'rental_added') {
        rentals += 1
      }
    }
    return {
      totalActions: filtered.length,
      netPoints: added - deducted,
      added,
      deducted,
      upgrades,
      rentals,
    }
  }, [filtered])

  const tlLabel =
    timeline === 'semaine'
      ? '7 derniers jours'
      : timeline === 'mois'
      ? 'Mois en cours'
      : "Depuis le début"

  return (
    <div style={{ minHeight: '100%', background: 'transparent' }}>
      <style>{`
        .rev-card {
          background: #FFFFFF;
          border: 1px solid rgba(0, 0, 0, 0.06);
          border-radius: 22px;
          box-shadow:
            0 1px 2px rgba(15, 23, 42, 0.02),
            0 4px 16px -2px rgba(15, 23, 42, 0.04);
        }
        .rev-row {
          transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), filter 0.16s ease;
        }
        .rev-row:hover {
          filter: brightness(0.985);
        }
        .adm-tab-bar {
          display: inline-flex;
          background: #E8EAED;
          border: 1px solid rgba(0, 0, 0, 0.05);
          border-radius: 13px;
          padding: 3px;
          gap: 2px;
        }
        .adm-tab {
          padding: 5px 12px;
          border-radius: 10px;
          font-size: 11.5px;
          font-weight: 500;
          border: none;
          cursor: pointer;
          white-space: nowrap;
          background: transparent;
          color: #64748B;
          transition: color 0.16s ease, background-color 0.18s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.18s ease, transform 0.12s ease;
        }
        .adm-tab:hover { color: #0F172A; }
        .adm-tab:active { transform: scale(0.97); }
        .adm-tab-active {
          background: #FFFFFF !important;
          color: #0F172A !important;
          font-weight: 600 !important;
          box-shadow: 0 1px 4px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04) !important;
        }
        .tnum { font-variant-numeric: tabular-nums; }
      `}</style>

      {/* Sticky frosted Apple header */}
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
            <span className="hidden sm:inline">Tableau de bord</span>
          </Link>
          <span className="text-slate-300 hidden sm:inline">·</span>
          <div className="min-w-0">
            <h1 className="adm-text-unveil text-[17px] sm:text-[18px] font-normal text-[#0F172A] tracking-[-0.01em] truncate m-0">
              Journal &amp; Points <span className="font-extrabold">• Points &amp; Niveaux</span>
            </h1>
          </div>
        </div>

        <div className="adm-in-right flex items-center gap-2.5 flex-wrap" style={animDelay(50)}>
          <div className="adm-tab-bar">
            {(['semaine', 'mois', 'tout'] as const).map((tl) => (
              <button
                key={tl}
                type="button"
                onClick={() => setTimeline(tl)}
                className={`adm-tab${timeline === tl ? ' adm-tab-active' : ''}`}
              >
                {tl === 'semaine' ? '7 jours' : tl === 'mois' ? 'Ce mois' : 'Depuis le début'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            title="Actualiser"
            className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900 active:scale-95 transition-[color,transform] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ padding: 'clamp(16px,2.5vw,24px) clamp(16px,3vw,28px)' }}>
        {/* Summary Strip */}
        <div className="rev-card adm-in-up p-5 sm:p-6 mb-5" style={animDelay(80)}>
          <p className="adm-sub-unveil text-[11px] font-bold text-slate-400 uppercase tracking-[0.08em] mb-3.5" style={animDelay(120)}>
            Synthèse du journal · {tlLabel}
          </p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <div>
              <p className="text-[11px] text-slate-400 mb-1">Actions enregistrées</p>
              <p className="tnum text-2xl sm:text-[28px] font-extrabold text-slate-900 leading-none">
                {loading && entries.length === 0 ? '—' : (
                  <AnimatedNumber
                    value={metrics.totalActions}
                    delay={140}
                    triggerKey={`${timeline}-${category}-${levelFilter}-${motionKey}-${entries.length > 0}`}
                  />
                )}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400 mb-1">Points ajoutés (net)</p>
              <p className="tnum text-2xl sm:text-[28px] font-extrabold text-emerald-700 leading-none">
                {loading && entries.length === 0 ? '—' : (
                  <>
                    <AnimatedNumber
                      value={metrics.netPoints}
                      prefix={metrics.netPoints >= 0 ? '+' : ''}
                      delay={180}
                      triggerKey={`${timeline}-${category}-${levelFilter}-${motionKey}-${entries.length > 0}`}
                    />{' '}
                    <span className="text-xs font-semibold text-slate-500">pts</span>
                  </>
                )}
              </p>
              <p className="text-[11px] text-slate-400 mt-1 tnum">
                {loading && entries.length === 0 ? 'Synchronisation…' : `+${metrics.added} attribués · −${metrics.deducted} retirés`}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400 mb-1">Locations créditées</p>
              <p className="tnum text-2xl sm:text-[28px] font-extrabold text-slate-900 leading-none">
                {loading && entries.length === 0 ? '—' : (
                  <AnimatedNumber
                    value={metrics.rentals}
                    delay={220}
                    triggerKey={`${timeline}-${category}-${levelFilter}-${motionKey}-${entries.length > 0}`}
                  />
                )}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400 mb-1">Changements de niveau</p>
              <p className="tnum text-2xl sm:text-[28px] font-extrabold text-[#B7882E] leading-none">
                {loading && entries.length === 0 ? '—' : (
                  <AnimatedNumber
                    value={metrics.upgrades}
                    delay={260}
                    triggerKey={`${timeline}-${category}-${levelFilter}-${motionKey}-${entries.length > 0}`}
                  />
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Filters Row (Counter-directional: Search from Left, Tabs from Right) */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div className="adm-in-left relative flex-1 max-w-md" style={animDelay(120)}>
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par client, N° IZM, véhicule, note ou admin..."
              className="w-full bg-white border border-slate-200/90 rounded-full pl-10 pr-9 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 shadow-2xs"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Effacer la recherche"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="adm-in-right flex items-center gap-2 flex-wrap" style={animDelay(150)}>
            <div className="adm-tab-bar overflow-x-auto">
              {(
                [
                  { id: 'tous', label: 'Tout' },
                  { id: 'points', label: 'Points ajoutés' },
                  { id: 'niveaux', label: 'Niveaux atteints' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategory(tab.id)}
                  className={`adm-tab${category === tab.id ? ' adm-tab-active' : ''}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="adm-tab-bar">
              {(['all', 'silver', 'gold', 'platinum'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevelFilter(lvl)}
                  className={`adm-tab${levelFilter === lvl ? ' adm-tab-active' : ''}`}
                >
                  {lvl === 'all' ? 'Toutes cartes' : PRIVILEGE_LEVELS[lvl].name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Desktop Sheet Table + Mobile List */}
        <div className="rev-card adm-in-up overflow-hidden" style={animDelay(180)}>
          {loading && entries.length === 0 ? (
            <div className="p-6 space-y-3 min-h-[260px]">
              {showDelayedSkeleton &&
                [1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-12 rounded-xl bg-slate-100/70 border border-black/[0.03]" />
                ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-14 px-6">
              <History className="w-8 h-8 text-slate-300 mx-auto mb-2.5" />
              <p className="text-sm font-semibold text-slate-700 m-0">
                Aucune action pour ces critères
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Les ajouts de points, locations et changements de niveau apparaissent ici automatiquement.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table with crisp white breathing space between tinted rows */}
              <div className="hidden md:block overflow-x-auto px-3 pb-3 pt-1">
                <table className="w-full text-left border-separate border-spacing-y-2">
                  <thead>
                    <tr className="text-[10.5px] font-bold uppercase tracking-[0.07em] text-slate-400">
                      <th className="py-2.5 pl-4 pr-3 w-14">Carte</th>
                      <th className="py-2.5 px-4">Membre</th>
                      <th className="py-2.5 px-4">Action</th>
                      <th className="py-2.5 px-4">Solde</th>
                      <th className="py-2.5 px-4">Détail complet</th>
                      <th className="py-2.5 px-4">Admin</th>
                      <th className="py-2.5 px-4 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((entry, idx) => {
                      const meta = ACTION_META[entry.actionType] || ACTION_META.client_updated
                      const { date, time } = formatDateTimeFr(entry.createdAt)
                      const def = PRIVILEGE_LEVELS[entry.level]
                      const isLevelEvent =
                        entry.actionType === 'level_upgraded_auto' ||
                        entry.actionType === 'level_changed_manual'
                      const actionTextColor = isLevelEvent
                        ? def.colors.badgeText
                        : entry.pointsDelta !== null && entry.pointsDelta > 0
                        ? '#0B7584'
                        : entry.pointsDelta !== null && entry.pointsDelta < 0
                        ? '#B91C1C'
                        : meta.text
                      return (
                        <tr
                          key={`${entry.id}-${motionKey}`}
                          onClick={() => {
                            if (entry.clientId) {
                              router.push(`/admin/clients-fideles?client=${entry.clientId}`)
                            }
                          }}
                          className={`rev-row adm-row-in ${entry.clientId ? 'cursor-pointer' : ''}`}
                          style={{
                            ...rowStagger(idx, 190),
                            backgroundColor: '#FFFFFF',
                            backgroundImage: def.colors.rowWashGradient,
                            boxShadow:
                              'inset 0 1px 0 rgba(255,255,255,0.95), 0 1px 3px rgba(15,23,42,0.04)',
                          }}
                        >
                          <td className="py-3.5 pl-4 pr-3 rounded-l-2xl border-y border-l border-slate-200/70">
                            <MetallicLionEmblem
                              level={entry.level}
                              width={38}
                              height={24}
                              surface="light"
                            />
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap border-y border-slate-200/70">
                            <div className="text-[13px] font-bold text-slate-900 flex items-center gap-1">
                              <span>{entry.clientName}</span>
                              {entry.clientId && (
                                <ArrowUpRight className="w-3 h-3 text-slate-400" />
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400">
                              {entry.memberNumber}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap border-y border-slate-200/70">
                            {isLevelEvent ? (
                              <span
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-bold tnum"
                                style={{
                                  background:
                                    'linear-gradient(135deg, #23262E 0%, #121419 100%)',
                                  color: def.colors.cardBackAccent,
                                  boxShadow: `0 4px 12px -2px ${def.colors.haloRgba}, inset 0 1px 0 rgba(255,255,255,0.16)`,
                                }}
                              >
                                <span
                                  className="w-1.5 h-1.5 rounded-full shrink-0"
                                  style={{ backgroundColor: def.colors.cardBackAccent }}
                                />
                                {entry.summary}
                              </span>
                            ) : (
                              <span
                                className="text-[12.5px] font-bold tnum"
                                style={{ color: actionTextColor }}
                              >
                                {entry.summary}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap tnum border-y border-slate-200/70">
                            {entry.oldBalance !== null && entry.newBalance !== null ? (
                              <span className="text-[12.5px] font-semibold text-slate-700">
                                {entry.oldBalance}{' '}
                                <span className="text-slate-300">→</span>{' '}
                                <strong className="text-slate-900">{entry.newBalance} pts</strong>
                              </span>
                            ) : (
                              <span className="text-xs text-slate-300">—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 max-w-md border-y border-slate-200/70">
                            <p className="text-[12.5px] text-slate-600 leading-snug line-clamp-2 m-0">
                              {entry.detail}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap border-y border-slate-200/70">
                            <span className="text-[11.5px] font-medium text-slate-500 bg-white/80 border border-slate-200/70 px-2 py-0.5 rounded-md">
                              @{entry.adminUsername}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap tnum rounded-r-2xl border-y border-r border-slate-200/70">
                            <div className="text-[12px] font-medium text-slate-700">{date}</div>
                            <div className="text-[10.5px] text-slate-400">{time}</div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked Cards with clean white separation */}
              <div className="md:hidden p-3 space-y-2.5 bg-white">
                {filtered.map((entry, idx) => {
                  const meta = ACTION_META[entry.actionType] || ACTION_META.client_updated
                  const { date, time } = formatDateTimeFr(entry.createdAt)
                  const def = PRIVILEGE_LEVELS[entry.level]
                  const isLevelEvent =
                    entry.actionType === 'level_upgraded_auto' ||
                    entry.actionType === 'level_changed_manual'
                  const actionTextColor = isLevelEvent
                    ? def.colors.badgeText
                    : entry.pointsDelta !== null && entry.pointsDelta > 0
                    ? '#0B7584'
                    : entry.pointsDelta !== null && entry.pointsDelta < 0
                    ? '#B91C1C'
                    : meta.text
                  return (
                    <div
                      key={`${entry.id}-mob-${motionKey}`}
                      onClick={() => {
                        if (entry.clientId) {
                          router.push(`/admin/clients-fideles?client=${entry.clientId}`)
                        }
                      }}
                      className="adm-row-in p-3.5 rounded-2xl border border-slate-200/75 flex items-start gap-3 active:opacity-80 cursor-pointer transition-opacity"
                      style={{
                        ...rowStagger(idx, 190),
                        backgroundColor: '#FFFFFF',
                        backgroundImage: def.colors.rowWashGradient,
                        boxShadow:
                          'inset 0 1px 0 rgba(255,255,255,0.95), 0 1px 3px rgba(15,23,42,0.04)',
                      }}
                    >
                      <MetallicLionEmblem
                        level={entry.level}
                        width={34}
                        height={22}
                        surface="light"
                        className="mt-0.5"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[13.5px] font-bold text-slate-900 truncate m-0">
                            {entry.clientName}
                          </p>
                          {isLevelEvent ? (
                            <span
                              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 tnum"
                              style={{
                                background:
                                  'linear-gradient(135deg, #23262E 0%, #121419 100%)',
                                color: def.colors.cardBackAccent,
                                boxShadow: `0 3px 10px -2px ${def.colors.haloRgba}, inset 0 1px 0 rgba(255,255,255,0.16)`,
                              }}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: def.colors.cardBackAccent }}
                              />
                              {entry.summary}
                            </span>
                          ) : (
                            <span
                              className="text-[12px] font-bold shrink-0 tnum"
                              style={{ color: actionTextColor }}
                            >
                              {entry.summary}
                            </span>
                          )}
                        </div>
                        <p className="text-[12px] text-slate-600 mt-1 leading-snug m-0">
                          {entry.detail}
                        </p>
                        <div className="flex items-center justify-between mt-2 text-[10.5px] text-slate-400 tnum">
                          <span>
                            {entry.memberNumber} · @{entry.adminUsername}
                          </span>
                          <span>
                            {date} · {time}
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
