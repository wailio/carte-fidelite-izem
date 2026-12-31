'use client'

import React, { useState, useEffect, useMemo, useCallback, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import {
  Search,
  Plus,
  RefreshCw,
  ArrowUpDown,
  ChevronUp,
  ChevronDown,
  Award,
  X,
  Phone,
  ChevronRight,
} from 'lucide-react'
import { PrivilegeCard } from '@/components/privilege/PrivilegeCard'
import { ClientCreateModal } from '@/components/privilege/ClientCreateModal'
import { ClientDetailDrawer } from '@/components/privilege/ClientDetailDrawer'
import {
  PRIVILEGE_LEVELS,
  PrivilegeLevel,
  isPrivilegeLevel,
} from '@/lib/privilege-config'
import type { AdminClientSummary } from '@/lib/privilege-repo'
import { readAdminCache, writeAdminCache } from '@/lib/admin-cache'
import { animDelay, rowStagger, useDelayedLoading } from '@/components/admin/AdminMotion'

type FilterTab = 'all' | PrivilegeLevel | 'proches'
type SortKey =
  | 'memberNumber'
  | 'firstName'
  | 'lastName'
  | 'rentalsCount'
  | 'totalSpent'
  | 'pointsBalance'

function ClientsFidelesContent() {
  const searchParams = useSearchParams()
  const router = useRouter()

  const [clients, setClients] = useState<AdminClientSummary[]>(
    () => readAdminCache<AdminClientSummary[]>('clients') ?? []
  )
  const [loading, setLoading] = useState(
    () => readAdminCache<AdminClientSummary[]>('clients') === null
  )
  const [refreshing, setRefreshing] = useState(false)
  const [motionKey, setMotionKey] = useState(0)
  const showDelayedSkeleton = useDelayedLoading(loading && clients.length === 0, 260)

  const [search, setSearch] = useState('')
  const [filterTab, setFilterTab] = useState<FilterTab>('all')
  const [sortKey, setSortKey] = useState<SortKey>('memberNumber')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null)

  // Sync URL params (?niveau=gold, ?filtre=proches, ?client=cli-001)
  useEffect(() => {
    const niveau = searchParams.get('niveau')
    const filtre = searchParams.get('filtre')
    const client = searchParams.get('client')

    if (isPrivilegeLevel(niveau)) {
      setFilterTab(niveau)
    } else if (filtre === 'proches') {
      setFilterTab('proches')
    }
    if (client) {
      setSelectedClientId(client)
    }
  }, [searchParams])

  const loadClients = useCallback(async (silent = false) => {
    const hasCache = readAdminCache<AdminClientSummary[]>('clients') !== null
    if (!silent && !hasCache) setLoading(true)
    try {
      const res = await fetch('/api/admin/privilege/clients?t=' + Date.now(), {
        cache: 'no-store',
      })
      if (res.ok) {
        const data = await res.json()
        const nextList = Array.isArray(data.clients) ? data.clients : []
        writeAdminCache('clients', nextList)
        setClients(nextList)
      }
    } catch {
      // ignore transient network error
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadClients(false)
  }, [loadClients])

  const handleRefresh = () => {
    setRefreshing(true)
    setMotionKey((k) => k + 1)
    loadClients(true)
  }

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir(
        key === 'pointsBalance' || key === 'totalSpent' || key === 'rentalsCount'
          ? 'desc'
          : 'asc'
      )
    }
  }

  const handleSelectTab = (tab: FilterTab) => {
    setFilterTab(tab)
    if (tab === 'all') {
      router.replace('/admin/clients-fideles')
    } else if (tab === 'proches') {
      router.replace('/admin/clients-fideles?filtre=proches')
    } else {
      router.replace(`/admin/clients-fideles?niveau=${tab}`)
    }
  }

  const openClient = (id: string) => {
    setSelectedClientId(id)
  }

  const closeClient = () => {
    setSelectedClientId(null)
    if (searchParams.get('client')) {
      router.replace('/admin/clients-fideles')
    }
  }

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase()

    const list = clients.filter((c) => {
      if (filterTab === 'proches' && !c.nearUpgrade) return false
      if (isPrivilegeLevel(filterTab) && c.level !== filterTab) return false
      if (q) {
        const hay = `${c.memberNumber} ${c.firstName} ${c.lastName} ${c.phone} ${c.username}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    return [...list].sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1
      switch (sortKey) {
        case 'memberNumber':
          return a.memberNumber.localeCompare(b.memberNumber) * mul
        case 'firstName':
          return a.firstName.localeCompare(b.firstName, 'fr') * mul
        case 'lastName':
          return a.lastName.localeCompare(b.lastName, 'fr') * mul
        case 'rentalsCount':
          return (a.rentalsCount - b.rentalsCount) * mul
        case 'totalSpent':
          return (a.totalSpent - b.totalSpent) * mul
        case 'pointsBalance':
          return (a.pointsBalance - b.pointsBalance) * mul
        default:
          return 0
      }
    })
  }, [clients, filterTab, search, sortKey, sortDir])

  const counts = useMemo(
    () => ({
      all: clients.length,
      silver: clients.filter((c) => c.level === 'silver').length,
      gold: clients.filter((c) => c.level === 'gold').length,
      platinum: clients.filter((c) => c.level === 'platinum').length,
      proches: clients.filter((c) => c.nearUpgrade).length,
    }),
    [clients]
  )

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="w-3 h-3 text-slate-300" />
    }
    return sortDir === 'asc' ? (
      <ChevronUp className="w-3.5 h-3.5 text-slate-900" />
    ) : (
      <ChevronDown className="w-3.5 h-3.5 text-slate-900" />
    )
  }

  return (
    <div style={{ minHeight: '100%', background: 'transparent' }}>
      <style>{`
        .cf-card {
          background: #FFFFFF;
          border: 1px solid rgba(0, 0, 0, 0.06);
          border-radius: 22px;
          box-shadow:
            0 1px 2px rgba(15, 23, 42, 0.02),
            0 4px 16px -2px rgba(15, 23, 42, 0.04);
        }
        .cf-row {
          transition: background 0.12s ease;
          border-bottom: 1px solid #F1F5F9;
        }
        .cf-row:last-child { border-bottom: none; }
        .cf-row:hover { background: #F8FAFC; }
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
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.04) !important;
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
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="adm-text-unveil text-[18px] font-normal text-[#0F172A] tracking-[-0.01em] m-0">
              Clients Fidèles <span className="font-extrabold">• Programme Privilège</span>
            </h1>
            <span
              className="adm-in-down px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white border border-slate-200 text-slate-700 tnum whitespace-nowrap shrink-0"
              style={animDelay(80)}
            >
              {clients.length} membres
            </span>
          </div>
          <p className="adm-sub-unveil text-[11.5px] text-slate-500 mt-0.5 m-0 hidden sm:block" style={animDelay(70)}>
            Cliquez sur une ligne pour consulter le dossier, ajouter une location ou ajuster les points.
          </p>
        </div>

        <div className="adm-in-right flex items-center gap-2.5" style={animDelay(50)}>
          <button
            type="button"
            onClick={handleRefresh}
            aria-label="Actualiser la liste"
            className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900 active:scale-95 cursor-pointer transition-[color,transform,background-color] duration-150"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 active:scale-[0.97] text-white text-xs sm:text-[13px] font-semibold cursor-pointer shadow-xs transition-[background-color,transform] duration-150 ease-out"
          >
            <Plus className="w-4 h-4" />
            <span>Nouveau client</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ padding: 'clamp(16px,2.5vw,24px) clamp(16px,3vw,28px)' }}>
        {/* Search & Level Filter Row (Counter-directional: Search from Left, Tabs from Right) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
          <div className="adm-in-left relative flex-1 max-w-md" style={animDelay(80)}>
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par N°, prénom, nom, téléphone ou identifiant..."
              className="w-full bg-white border border-slate-200/90 rounded-full pl-10 pr-9 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 shadow-2xs transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Effacer"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="adm-in-right adm-tab-bar overflow-x-auto max-w-full" style={animDelay(110)}>
            {(
              [
                { id: 'all', label: `Tous (${counts.all})` },
                { id: 'silver', label: `Silver (${counts.silver})` },
                { id: 'gold', label: `Gold (${counts.gold})` },
                { id: 'platinum', label: `Platinum (${counts.platinum})` },
                { id: 'proches', label: `Proches < 50 pts (${counts.proches})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={`adm-tab tnum${filterTab === tab.id ? ' adm-tab-active' : ''}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sheet Table Card */}
        <div className="cf-card adm-in-up overflow-hidden" style={animDelay(140)}>
          {loading && clients.length === 0 ? (
            <div className="p-5 space-y-2.5 min-h-[260px]">
              {showDelayedSkeleton &&
                [1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-14 rounded-xl bg-slate-100/70 border border-black/[0.03]" />
                ))}
            </div>
          ) : clients.length === 0 ? (
            /* Empty state: zero clients total */
            <div className="text-center py-16 px-6">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <Award className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-slate-900 m-0">
                Aucun client fidèle pour le moment
              </h2>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Créez la première carte Privilège pour commencer le suivi des locations et points en agence.
              </p>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F172A] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Créer le premier client</span>
              </button>
            </div>
          ) : filteredAndSorted.length === 0 ? (
            /* Empty state: filtered */
            <div className="text-center py-14 px-6">
              <p className="text-sm font-semibold text-slate-700 m-0">
                Aucun membre ne correspond à cette recherche
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  handleSelectTab('all')
                }}
                className="mt-3 px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            <>
              {/* Desktop Clean Sheet Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[10.5px] font-bold uppercase tracking-[0.07em] text-slate-400">
                      <th className="py-3 pl-5 pr-2 w-14">
                        <span className="sr-only">Carte</span>
                      </th>
                      <th className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => handleSort('memberNumber')}
                          className="inline-flex items-center gap-1 uppercase cursor-pointer hover:text-slate-700"
                        >
                          <span>N°</span>
                          {renderSortIcon('memberNumber')}
                        </button>
                      </th>
                      <th className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => handleSort('firstName')}
                          className="inline-flex items-center gap-1 uppercase cursor-pointer hover:text-slate-700"
                        >
                          <span>Prénom</span>
                          {renderSortIcon('firstName')}
                        </button>
                      </th>
                      <th className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => handleSort('lastName')}
                          className="inline-flex items-center gap-1 uppercase cursor-pointer hover:text-slate-700"
                        >
                          <span>Nom</span>
                          {renderSortIcon('lastName')}
                        </button>
                      </th>
                      <th className="py-3 px-3">Téléphone</th>
                      <th className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleSort('rentalsCount')}
                          className="inline-flex items-center gap-1 uppercase cursor-pointer hover:text-slate-700"
                        >
                          <span>Locations</span>
                          {renderSortIcon('rentalsCount')}
                        </button>
                      </th>
                      <th className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleSort('totalSpent')}
                          className="inline-flex items-center gap-1 uppercase cursor-pointer hover:text-slate-700"
                        >
                          <span>Total dépensé (DA)</span>
                          {renderSortIcon('totalSpent')}
                        </button>
                      </th>
                      <th className="py-3 pl-3 pr-5 text-right">
                        <button
                          type="button"
                          onClick={() => handleSort('pointsBalance')}
                          className="inline-flex items-center gap-1 uppercase cursor-pointer hover:text-slate-700"
                        >
                          <span>Points</span>
                          {renderSortIcon('pointsBalance')}
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAndSorted.map((c, idx) => (
                      <tr
                        key={`${c.id}-${motionKey}`}
                        onClick={() => openClient(c.id)}
                        style={rowStagger(idx, 150)}
                        className="cf-row adm-row-in cursor-pointer group"
                      >
                        {/* Far left: Mini card, zero card name */}
                        <td className="py-3 pl-5 pr-2">
                          <PrivilegeCard level={c.level} variant="mini" />
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap font-mono text-[12px] font-bold text-slate-600 tnum">
                          {c.memberNumber}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-[13.5px] font-semibold text-slate-900">
                          {c.firstName}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-[13.5px] font-bold text-slate-900">
                          {c.lastName}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-[12.5px] text-slate-600 tnum">
                          {c.phone}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap text-[13px] font-semibold text-slate-700 tnum">
                          {c.rentalsCount}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap text-[13px] font-semibold text-slate-800 tnum">
                          {c.totalSpent.toLocaleString('fr-FR')} DA
                        </td>
                        <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap tnum">
                          <div className="inline-flex items-center gap-2 justify-end">
                            {c.nearUpgrade && c.nextLevel && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                                −{c.pointsToNext} pts · {PRIVILEGE_LEVELS[c.nextLevel].name}
                              </span>
                            )}
                            <span className="text-[14px] font-extrabold text-slate-900">
                              {c.pointsBalance}
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-600 transition-colors" />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Compact Cards List */}
              <div className="md:hidden divide-y divide-slate-100">
                {filteredAndSorted.map((c, idx) => (
                  <button
                    key={`${c.id}-mob-${motionKey}`}
                    type="button"
                    onClick={() => openClient(c.id)}
                    style={rowStagger(idx, 150)}
                    className="adm-row-in w-full text-left p-4 flex items-center gap-3 active:bg-slate-50 cursor-pointer"
                  >
                    <PrivilegeCard level={c.level} variant="mini" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[14px] font-bold text-slate-900 truncate m-0">
                          {c.firstName} {c.lastName}
                        </p>
                        <span className="text-[13.5px] font-extrabold text-slate-900 tnum shrink-0">
                          {c.pointsBalance} pts
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-1 text-[11.5px] text-slate-500 tnum">
                        <span className="flex items-center gap-1.5 truncate">
                          <span className="font-mono font-semibold text-slate-600">
                            {c.memberNumber}
                          </span>
                          <span>·</span>
                          <Phone className="w-3 h-3 shrink-0 text-slate-400" />
                          <span>{c.phone}</span>
                        </span>
                        <span className="font-semibold text-slate-700 shrink-0">
                          {c.rentalsCount} loc. · {c.totalSpent.toLocaleString('fr-FR')} DA
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Create New Client Modal */}
      <ClientCreateModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={() => {
          loadClients(true)
        }}
      />

      {/* Slide-Over Client Detail Panel */}
      <ClientDetailDrawer
        clientId={selectedClientId}
        onClose={closeClient}
        onChanged={() => loadClients(true)}
      />
    </div>
  )
}

export default function ClientsFidelesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 space-y-4">
          <div className="h-10 w-64 bg-slate-200/70 rounded-xl animate-pulse" />
          <div className="h-72 bg-white rounded-3xl animate-pulse" />
        </div>
      }
    >
      <ClientsFidelesContent />
    </Suspense>
  )
}
