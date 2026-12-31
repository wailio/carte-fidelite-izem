'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  HardDrive,
  Trash2,
  RefreshCw,
  AlertTriangle,
  ChevronDown,
  Plus,
  RotateCcw,
  Save,
  X,
  CheckCircle2,
} from 'lucide-react'
import { showIosToast, showIosConfirm } from '@/components/ui/ios-dialog'
import { MetallicLionEmblem, PrivilegeCard } from '@/components/privilege/PrivilegeCard'
import {
  PRIVILEGE_LEVEL_ORDER,
  PRIVILEGE_LEVELS,
  PrivilegeBenefitItem,
  PrivilegeLevel,
  PrivilegeLevelsSnapshot,
  PrivilegeProgramSettings,
  getDefaultPrivilegeSnapshot,
  getLevelBenefitItems,
} from '@/lib/privilege-config'
import { publishPrivilegeSettingsClient } from '@/hooks/usePrivilegeLevels'
import { readAdminCache, writeAdminCache } from '@/lib/admin-cache'
import { AnimatedNumber, animDelay } from '@/components/admin/AdminMotion'

interface StorageAudit {
  totalFiles: number
  totalSizeBytes: number
  totalSizeFormatted: string
  activeCount: number
  clientDocsCount?: number
  clientDocsSizeBytes?: number
  clientDocsSizeFormatted?: string
  orphanCount: number
  orphanSizeBytes: number
  orphanSizeFormatted: string
  orphanFiles: { name: string; size: number; formattedSize: string; createdAt?: string }[]
}

function cloneSnapshot(s: PrivilegeLevelsSnapshot): PrivilegeLevelsSnapshot {
  const cloneTier = (lvl: PrivilegeLevel) => {
    const items = getLevelBenefitItems(s[lvl]).map((item) => ({
      label: item.label,
      visible: item.visible !== false,
    }))
    return {
      threshold: s[lvl].threshold,
      benefitItems: items,
      benefits: items.filter((item) => item.visible).map((item) => item.label),
    }
  }
  return {
    silver: cloneTier('silver'),
    gold: cloneTier('gold'),
    platinum: cloneTier('platinum'),
  }
}

export default function AdminSettingsPage() {
  const cachedSettings = readAdminCache<PrivilegeProgramSettings>('settings')
  const cachedAudit = readAdminCache<StorageAudit>('storage-audit')

  // ── Left Column: Privilege Cards & Offer Settings ────────────────────────
  const [settings, setSettings] = useState<PrivilegeProgramSettings>(
    () =>
      cachedSettings ?? {
        current: getDefaultPrivilegeSnapshot(),
        previous: null,
        updatedAt: null,
        updatedBy: null,
      }
  )
  const [draft, setDraft] = useState<PrivilegeLevelsSnapshot>(() =>
    cachedSettings ? cloneSnapshot(cachedSettings.current) : getDefaultPrivilegeSnapshot()
  )
  const [loadingSettings, setLoadingSettings] = useState(() => !cachedSettings)
  const [savingSettings, setSavingSettings] = useState(false)
  const [restoredNotice, setRestoredNotice] = useState(false)
  const [expandedLevel, setExpandedLevel] = useState<PrivilegeLevel | null>('silver')
  const [newBenefitText, setNewBenefitText] = useState<Record<PrivilegeLevel, string>>({
    silver: '',
    gold: '',
    platinum: '',
  })

  // ── Right Column: Compact Supabase Storage Audit ─────────────────────────
  const [audit, setAudit] = useState<StorageAudit | null>(() => cachedAudit)
  const [loadingAudit, setLoadingAudit] = useState(() => !cachedAudit)
  const [cleaning, setCleaning] = useState(false)
  const [motionKey, setMotionKey] = useState(0)
  const [ringDrawn, setRingDrawn] = useState(false)

  const fetchSettings = useCallback(async () => {
    if (!readAdminCache('settings')) setLoadingSettings(true)
    try {
      const res = await fetch('/api/admin/privilege/settings', { cache: 'no-store' })
      if (res.ok) {
        const data = await res.json()
        if (data?.settings?.current) {
          const loaded = data.settings as PrivilegeProgramSettings
          const normalizedSettings: PrivilegeProgramSettings = {
            ...loaded,
            current: cloneSnapshot(loaded.current),
            previous: loaded.previous ? cloneSnapshot(loaded.previous) : null,
          }
          writeAdminCache('settings', normalizedSettings)
          setSettings(normalizedSettings)
          setDraft(cloneSnapshot(normalizedSettings.current))
          setRestoredNotice(false)
        }
      }
    } catch (err) {
      console.error('Failed to load privilege settings:', err)
    } finally {
      setLoadingSettings(false)
    }
  }, [])

  const fetchStorageAudit = useCallback(async () => {
    if (!readAdminCache('storage-audit')) setLoadingAudit(true)
    try {
      const res = await fetch('/api/admin/storage-cleanup', { cache: 'no-store' })
      if (res.ok) {
        const data = await res.json()
        writeAdminCache('storage-audit', data)
        setAudit(data)
      }
    } catch (err) {
      console.error('Failed to load storage audit:', err)
    } finally {
      setLoadingAudit(false)
    }
  }, [])

  useEffect(() => {
    fetchSettings()
    fetchStorageAudit()
  }, [fetchSettings, fetchStorageAudit])

  useEffect(() => {
    if (loadingAudit) {
      setRingDrawn(false)
      return
    }
    const id = window.setTimeout(() => setRingDrawn(true), 240)
    return () => window.clearTimeout(id)
  }, [loadingAudit, motionKey])

  const isDirty = JSON.stringify(draft) !== JSON.stringify(settings.current)
  const canRestoreLastOffer = Boolean(settings.previous) || isDirty

  const handleRestoreLastOffer = () => {
    // If there is a saved previous offer in DB (and we aren't already viewing it), restore it into draft.
    // Otherwise restore the currently published offer into draft (discarding unsaved changes).
    const prevDifferent =
      settings.previous &&
      JSON.stringify(settings.previous) !== JSON.stringify(draft)

    if (prevDifferent && settings.previous) {
      setDraft(cloneSnapshot(settings.previous))
      setRestoredNotice(true)
      showIosToast('Dernière offre chargée — cliquez sur Enregistrer pour la publier', 'info')
    } else if (isDirty) {
      setDraft(cloneSnapshot(settings.current))
      setRestoredNotice(false)
      showIosToast('Offre publiée actuelle restaurée dans l’éditeur', 'info')
    }
  }

  const handleDiscardChanges = () => {
    setDraft(cloneSnapshot(settings.current))
    setRestoredNotice(false)
  }

  const handleSaveSettings = async () => {
    const sPts = Math.trunc(Number(draft.silver.threshold) || 0)
    const gPts = Math.trunc(Number(draft.gold.threshold) || 0)
    const pPts = Math.trunc(Number(draft.platinum.threshold) || 0)

    if (sPts < 0) {
      showIosToast('Le seuil Silver doit être ≥ 0 points.', 'error')
      return
    }
    if (gPts <= sPts) {
      showIosToast('Le seuil Gold doit être supérieur au seuil Silver.', 'error')
      return
    }
    if (pPts <= gPts) {
      showIosToast('Le seuil Platinum doit être supérieur au seuil Gold.', 'error')
      return
    }

    for (const lvl of PRIVILEGE_LEVEL_ORDER) {
      const cleanedItems = getLevelBenefitItems(draft[lvl])
        .map((item) => ({ label: item.label.trim(), visible: item.visible }))
        .filter((item) => item.label.length > 0)
      if (cleanedItems.length === 0) {
        showIosToast(
          `Ajoutez au moins un avantage pour la carte ${PRIVILEGE_LEVELS[lvl].name}.`,
          'error'
        )
        return
      }
    }

    setSavingSettings(true)
    try {
      const buildTierPayload = (lvl: PrivilegeLevel, threshold: number) => {
        const items: PrivilegeBenefitItem[] = getLevelBenefitItems(draft[lvl])
          .map((item) => ({ label: item.label.trim(), visible: item.visible !== false }))
          .filter((item) => item.label.length > 0)
        return {
          threshold,
          benefitItems: items,
          benefits: items.filter((i) => i.visible).map((i) => i.label),
        }
      }

      const payload: PrivilegeLevelsSnapshot = {
        silver: buildTierPayload('silver', sPts),
        gold: buildTierPayload('gold', gPts),
        platinum: buildTierPayload('platinum', pPts),
      }

      const res = await fetch('/api/admin/privilege/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ levels: payload }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data?.error || 'Erreur lors de la sauvegarde')
      }

      const updated = data.settings as PrivilegeProgramSettings
      const normalizedUpdated: PrivilegeProgramSettings = {
        ...updated,
        current: cloneSnapshot(updated.current),
        previous: updated.previous ? cloneSnapshot(updated.previous) : null,
      }
      setSettings(normalizedUpdated)
      setDraft(cloneSnapshot(normalizedUpdated.current))
      setRestoredNotice(false)
      writeAdminCache('settings', normalizedUpdated)
      publishPrivilegeSettingsClient(normalizedUpdated.current)
      showIosToast('Cartes et avantages enregistrés et publiés ✓', 'success')
    } catch (err: any) {
      showIosToast(err?.message || 'Erreur lors de la sauvegarde', 'error')
    } finally {
      setSavingSettings(false)
    }
  }

  const updateThreshold = (lvl: PrivilegeLevel, rawVal: string) => {
    const num = Math.max(0, Math.trunc(Number(rawVal) || 0))
    setDraft((prev) => ({
      ...prev,
      [lvl]: { ...prev[lvl], threshold: num },
    }))
  }

  const updateBenefitAt = (lvl: PrivilegeLevel, idx: number, value: string) => {
    setDraft((prev) => {
      const items = (prev[lvl].benefitItems ?? getLevelBenefitItems(prev[lvl])).map((i) => ({ ...i }))
      if (!items[idx]) return prev
      items[idx] = { ...items[idx], label: value }
      return {
        ...prev,
        [lvl]: {
          ...prev[lvl],
          benefitItems: items,
          benefits: items.filter((i) => i.visible && i.label.trim().length > 0).map((i) => i.label.trim()),
        },
      }
    })
  }

  const toggleBenefitVisibilityAt = (lvl: PrivilegeLevel, idx: number) => {
    setDraft((prev) => {
      const items = (prev[lvl].benefitItems ?? getLevelBenefitItems(prev[lvl])).map((i) => ({ ...i }))
      if (!items[idx]) return prev
      items[idx] = { ...items[idx], visible: !items[idx].visible }
      return {
        ...prev,
        [lvl]: {
          ...prev[lvl],
          benefitItems: items,
          benefits: items.filter((i) => i.visible && i.label.trim().length > 0).map((i) => i.label.trim()),
        },
      }
    })
  }

  const removeBenefitAt = (lvl: PrivilegeLevel, idx: number) => {
    setDraft((prev) => {
      const items = (prev[lvl].benefitItems ?? getLevelBenefitItems(prev[lvl])).map((i) => ({ ...i }))
      if (items.length <= 1) {
        showIosToast('Chaque carte doit conserver au moins 1 avantage.', 'info')
        return prev
      }
      const nextItems = items.filter((_, i) => i !== idx)
      return {
        ...prev,
        [lvl]: {
          ...prev[lvl],
          benefitItems: nextItems,
          benefits: nextItems.filter((i) => i.visible && i.label.trim().length > 0).map((i) => i.label.trim()),
        },
      }
    })
  }

  const addBenefit = (lvl: PrivilegeLevel) => {
    const clean = newBenefitText[lvl].trim()
    if (!clean) return
    setDraft((prev) => {
      const items = (prev[lvl].benefitItems ?? getLevelBenefitItems(prev[lvl])).map((i) => ({ ...i }))
      const nextItems = [...items, { label: clean, visible: true }]
      return {
        ...prev,
        [lvl]: {
          ...prev[lvl],
          benefitItems: nextItems,
          benefits: nextItems.filter((i) => i.visible && i.label.trim().length > 0).map((i) => i.label.trim()),
        },
      }
    })
    setNewBenefitText((prev) => ({ ...prev, [lvl]: '' }))
  }

  // ── Storage Actions ──────────────────────────────────────────────────────
  const handleCleanOrphans = async () => {
    if (!audit || audit.orphanCount === 0) {
      showIosToast('Aucun fichier orphelin à nettoyer ✓', 'info')
      return
    }

    const confirmed = await showIosConfirm({
      title: "Libérer l'espace Supabase",
      message: `Voulez-vous supprimer définitivement les ${audit.orphanCount} fichiers orphelins (${audit.orphanSizeFormatted}) du stockage Supabase ?`,
      confirmText: 'Nettoyer et libérer',
      isDestructive: true,
    })
    if (!confirmed) return

    setCleaning(true)
    try {
      const res = await fetch('/api/admin/storage-cleanup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'clean-orphans' }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Erreur lors du nettoyage')
      }

      const data = await res.json()
      showIosToast(`${data.freedFormatted || ''} libérés avec succès ✓`, 'success')
      await fetchStorageAudit()
    } catch (err: any) {
      showIosToast(err.message || 'Erreur lors du nettoyage', 'error')
    } finally {
      setCleaning(false)
    }
  }

  const handleDeleteSingleFile = async (fileName: string) => {
    const confirmed = await showIosConfirm({
      title: 'Supprimer le fichier',
      message: `Supprimer définitivement "${fileName}" de Supabase ?`,
      confirmText: 'Supprimer',
      isDestructive: true,
    })
    if (!confirmed) return

    try {
      const res = await fetch('/api/admin/storage-cleanup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete-file', fileName }),
      })
      if (!res.ok) throw new Error('Échec de la suppression')
      showIosToast('Fichier supprimé définitivement ✓', 'info')
      await fetchStorageAudit()
    } catch (err: any) {
      showIosToast(err.message || 'Erreur', 'error')
    }
  }

  const totalSizeBytes = audit?.totalSizeBytes || 0
  const FREE_TIER_BYTES = 1024 * 1024 * 1024 // 1 Go
  const usedPercentage = Math.min(100, (totalSizeBytes / FREE_TIER_BYTES) * 100)
  const formattedPercent =
    usedPercentage > 0 && usedPercentage < 0.1
      ? '<0.1%'
      : usedPercentage >= 0.1
        ? `${usedPercentage.toFixed(1)}%`
        : '0%'

  const ringRadius = 22
  const ringCircumference = 2 * Math.PI * ringRadius
  const visualProgress = totalSizeBytes > 0 ? Math.max(4, usedPercentage) : 0
  const targetDashoffset = ringCircumference - (visualProgress / 100) * ringCircumference
  const strokeDashoffset = ringDrawn ? targetDashoffset : ringCircumference
  const ringColor =
    usedPercentage > 85 ? '#EF4444' : usedPercentage > 65 ? '#F59E0B' : '#10B981'

  return (
    <div className="min-h-screen pb-16" style={{ background: 'transparent' }}>
      {/* Header */}
      <div
        style={{
          background: 'rgba(255, 255, 255, 0.82)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(0, 0, 0, 0.05)',
          padding: '20px 32px',
          position: 'sticky',
          top: 0,
          zIndex: 40,
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1
              className="adm-text-unveil"
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 22,
                fontWeight: 300,
                color: '#0F172A',
                letterSpacing: '-0.02em',
              }}
            >
              Paramètres{' '}
              <span className="font-extrabold text-[#0F172A]">• Cartes &amp; Stockage</span>
            </h1>
            <p className="adm-sub-unveil" style={{ fontSize: 12.5, color: '#64748B', marginTop: 2, ...animDelay(70) }}>
              Configurez les seuils de points et les avantages de chaque carte Privilège
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setMotionKey((k) => k + 1)
              fetchSettings()
              fetchStorageAudit()
            }}
            disabled={loadingAudit || loadingSettings}
            style={animDelay(40)}
            className="adm-in-right inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#0F172A] bg-white hover:bg-[#F8FAFC] border border-[#E5E7EB] shadow-2xs active:scale-[0.97] transition-[background-color,transform] duration-150 cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loadingAudit || loadingSettings ? 'animate-spin text-[#0F172A]' : 'text-[#64748B]'}`}
            />
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      {/* Main Two-Column Grid: Left = Stacked Cards Editor (from Left), Right = Compact Storage Card (from Right) */}
      <div className="p-6 lg:p-8 max-w-[1220px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ── LEFT SIDE: Stacked Privilege Cards (1 per line, client hero design) ── */}
          <div className="lg:col-span-8 space-y-4">
            {/* Action Bar */}
            <div className="adm-in-down flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl px-4 py-3 border border-black/[0.06] shadow-2xs" style={animDelay(60)}>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-[#0F172A]">
                  Offres &amp; Paliers des Cartes Privilège
                </p>
                <p className="text-[11.5px] text-[#64748B]">
                  {restoredNotice
                    ? 'Dernière offre restaurée — cliquez sur Enregistrer pour publier.'
                    : isDirty
                      ? 'Modifications non publiées.'
                      : settings.updatedAt
                        ? `Publiée le ${new Date(settings.updatedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`
                        : 'Cliquez sur une carte pour modifier ses points et avantages.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleRestoreLastOffer}
                  disabled={!canRestoreLastOffer || savingSettings}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#F8FAFC] hover:bg-[#F1F5F9] text-[#334155] border border-[#E2E8F0] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restaurer la dernière offre</span>
                </button>

                {isDirty && (
                  <button
                    type="button"
                    onClick={handleDiscardChanges}
                    disabled={savingSettings}
                    className="px-2.5 py-2 rounded-xl text-xs font-semibold text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                  >
                    Annuler
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSaveSettings}
                  disabled={!isDirty || savingSettings}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#0F172A] hover:bg-[#1E293B] text-white shadow-xs transition-[background-color,opacity,transform] duration-150 cursor-pointer active:scale-[0.97] disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingSettings ? 'Publication…' : 'Enregistrer et publier'}</span>
                </button>
              </div>
            </div>

            {/* 3 Stacked Cards (Silver, Gold, Platinum — cascading cleanly from the Left) */}
            <div className="space-y-3.5">
              {PRIVILEGE_LEVEL_ORDER.map((lvl, idx) => {
                const def = PRIVILEGE_LEVELS[lvl]
                const tierDraft = draft[lvl]
                const isOpen = expandedLevel === lvl
                const nextLvl = def.nextLevel
                const nextThreshold = nextLvl ? draft[nextLvl].threshold : null

                return (
                  <div key={lvl} className="adm-in-left space-y-2" style={animDelay(90 + idx * 75)}>
                    {/* Main Card Shape — Identical design to Client Hero Card */}
                    <button
                      type="button"
                      onClick={() => setExpandedLevel((cur) => (cur === lvl ? null : lvl))}
                      className="w-full text-left relative rounded-[24px] overflow-hidden p-4 shadow-[0_12px_30px_-12px_rgba(15,23,42,0.34)] cursor-pointer active:scale-[0.992] transition-transform duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B7584]"
                      style={{
                        backgroundImage: def.colors.clientFrameBg,
                        border: `1px solid ${def.colors.clientFrameBorder}`,
                      }}
                    >
                      {/* Ambient Blurred Tilted Card Layer */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 overflow-hidden opacity-40"
                        style={{ filter: 'blur(3px)' }}
                      >
                        <div className="absolute -left-5 -top-5 w-[132px] -rotate-12">
                          <PrivilegeCard level={lvl} variant="medium" />
                        </div>
                        <div className="absolute -right-4 top-2 w-[142px] rotate-[16deg] opacity-75">
                          <PrivilegeCard level={lvl} variant="medium" />
                        </div>
                      </div>

                      {/* Dark Ambient Veil */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background:
                            'radial-gradient(circle at 22% 18%, rgba(255,255,255,0.06), rgba(10,12,16,0.58) 72%)',
                        }}
                      />

                      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        {/* Left: Emblem + Tier Badge + Title */}
                        <div className="flex items-center gap-3 min-w-0">
                          <MetallicLionEmblem level={lvl} width={48} height={32} />
                          <span aria-hidden="true" className="w-px h-8 bg-white/20 shrink-0" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wider"
                                style={{
                                  backgroundImage: def.colors.metallicGradient,
                                  color: '#111827',
                                }}
                              >
                                {def.upperName}
                              </span>
                              <span className="text-[11px] font-medium text-white/65">
                                Palier {idx + 1}
                              </span>
                            </div>
                            <p className="text-[15.5px] font-bold text-white leading-tight mt-1">
                              Carte {def.name}
                            </p>
                          </div>
                        </div>

                        {/* Right: Frosted Mini Stats Pill + Expand Chevron */}
                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="rounded-[14px] px-3.5 py-2 bg-white/[0.08] border border-white/[0.12] backdrop-blur-md flex items-center gap-3">
                            <div className="pr-3 border-r border-white/15">
                              <p
                                className="text-[18px] font-extrabold leading-none tnum"
                                style={{ color: def.colors.cardBackAccent }}
                              >
                                {tierDraft.threshold}
                              </p>
                              <p className="text-[10px] font-medium text-white/70 mt-0.5">
                                pts requis
                              </p>
                            </div>
                            <div>
                              <p className="text-[13px] font-bold text-white leading-none tnum">
                                {(tierDraft.benefitItems ?? []).filter((i) => i.visible).length}
                                <span className="text-white/50 font-medium">
                                  /{(tierDraft.benefitItems ?? tierDraft.benefits).length}
                                </span>
                              </p>
                              <p className="text-[10px] font-medium text-white/70 mt-0.5">
                                visibles
                              </p>
                            </div>
                          </div>

                          <div
                            className={`w-8 h-8 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-white/85 transition-transform duration-200 ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          >
                            <ChevronDown className="w-4 h-4" />
                          </div>
                        </div>
                      </div>
                    </button>

                    {/* Smooth Collapsible Editor for Threshold & Features */}
                    <div
                      className="grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{
                        gridTemplateRows: isOpen ? '1fr' : '0fr',
                        opacity: isOpen ? 1 : 0,
                      }}
                    >
                      <div className="overflow-hidden">
                        <div className="bg-white rounded-[20px] border border-black/[0.07] p-4 sm:p-5 shadow-xs space-y-4">
                          {/* Points to Reach This Level */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
                            <div>
                              <label
                                htmlFor={`threshold-${lvl}`}
                                className="block text-[12.5px] font-bold text-[#0F172A]"
                              >
                                Points pour atteindre {def.name}
                              </label>
                              <p className="text-[11px] text-[#64748B] mt-0.5">
                                {lvl === 'silver'
                                  ? 'Seuil de départ (généralement 0 pt).'
                                  : nextThreshold !== null
                                    ? `Doit être compris entre ${draft.silver.threshold + 1} et ${nextThreshold - 1} pts.`
                                    : `Doit être supérieur à ${draft.gold.threshold} pts (seuil Gold).`}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <input
                                id={`threshold-${lvl}`}
                                type="number"
                                min={lvl === 'silver' ? 0 : draft.silver.threshold + 1}
                                value={tierDraft.threshold}
                                onChange={(e) => updateThreshold(lvl, e.target.value)}
                                className="w-24 h-10 px-3 rounded-xl bg-white border border-[#CBD5E1] focus:border-[#0B7584] text-sm font-bold text-[#0F172A] text-right outline-none tnum"
                              />
                              <span className="text-xs font-semibold text-[#64748B]">pts</span>
                            </div>
                          </div>

                          {/* Features List */}
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-[12px] font-bold text-[#0F172A]">
                                Avantages de la carte {def.name} (
                                {(tierDraft.benefitItems ?? []).filter((i) => i.visible).length}/
                                {(tierDraft.benefitItems ?? getLevelBenefitItems(tierDraft)).length} visibles)
                              </p>
                              <span className="text-[11px] text-[#64748B]">
                                Activez le bouton pour afficher côté client
                              </span>
                            </div>

                            <div className="space-y-2">
                              {(tierDraft.benefitItems ?? getLevelBenefitItems(tierDraft)).map((item, bIdx) => (
                                <div
                                  key={`${lvl}-b-${bIdx}`}
                                  className={`flex items-center gap-2 transition-opacity duration-200 ${
                                    item.visible ? 'opacity-100' : 'opacity-60'
                                  }`}
                                >
                                  <span
                                    className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold"
                                    style={{
                                      backgroundColor: def.colors.badgeBg,
                                      color: def.colors.badgeText,
                                      border: `1px solid ${def.colors.badgeBorder}`,
                                    }}
                                  >
                                    {bIdx + 1}
                                  </span>
                                  <input
                                    type="text"
                                    value={item.label}
                                    onChange={(e) => updateBenefitAt(lvl, bIdx, e.target.value)}
                                    placeholder="Libellé de l'avantage"
                                    className={`flex-1 h-9 px-3 rounded-xl border text-[13px] outline-none transition-colors ${
                                      item.visible
                                        ? 'bg-[#F8FAFC] border-[#E2E8F0] focus:border-[#0B7584] focus:bg-white text-[#0F172A]'
                                        : 'bg-[#F1F5F9] border-[#E2E8F0] text-[#64748B] line-through decoration-[#94A3B8]'
                                    }`}
                                  />
                                  {/* Apple/iOS Visibility Toggle Switch */}
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={item.visible}
                                    aria-label={`${item.visible ? 'Masquer' : 'Afficher'} l'avantage ${bIdx + 1} pour les clients`}
                                    title={
                                      item.visible
                                        ? 'Visible sur la carte client (cliquer pour masquer)'
                                        : 'Masqué sur la carte client (cliquer pour afficher)'
                                    }
                                    onClick={() => toggleBenefitVisibilityAt(lvl, bIdx)}
                                    className={`relative inline-flex h-[26px] w-[46px] shrink-0 cursor-pointer items-center rounded-full p-[2px] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                      item.visible ? 'bg-[#34C759]' : 'bg-[#D1D5DB]'
                                    }`}
                                  >
                                    <span
                                      aria-hidden="true"
                                      className={`pointer-events-none inline-block h-[22px] w-[22px] rounded-full bg-white shadow-[0_2px_4px_rgba(0,0,0,0.18),0_0_1px_rgba(0,0,0,0.08)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                        item.visible ? 'translate-x-[20px]' : 'translate-x-0'
                                      }`}
                                    />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeBenefitAt(lvl, bIdx)}
                                    aria-label={`Supprimer l'avantage ${bIdx + 1}`}
                                    className="w-8 h-8 rounded-xl bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>

                            {/* Add New Benefit */}
                            <div className="flex items-center gap-2 pt-1.5">
                              <input
                                type="text"
                                value={newBenefitText[lvl]}
                                onChange={(e) =>
                                  setNewBenefitText((prev) => ({
                                    ...prev,
                                    [lvl]: e.target.value,
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault()
                                    addBenefit(lvl)
                                  }
                                }}
                                placeholder={`Ajouter un avantage ${def.name}…`}
                                className="flex-1 h-9 px-3 rounded-xl bg-white border border-dashed border-[#CBD5E1] focus:border-[#0B7584] text-[12.5px] text-[#0F172A] outline-none transition-colors"
                              />
                              <button
                                type="button"
                                onClick={() => addBenefit(lvl)}
                                className="inline-flex items-center gap-1 h-9 px-3 rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#0F172A] text-xs font-semibold cursor-pointer transition-colors shrink-0"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Ajouter</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* ── RIGHT SIDE: Compact & Thinner Supabase Storage Card (slides in from Right) ── */}
          <div className="lg:col-span-4 lg:sticky lg:top-24 adm-in-right" style={animDelay(140)}>
            <div className="bg-white rounded-[20px] p-4 border border-black/[0.06] shadow-xs space-y-3.5">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
                    <HardDrive className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[13px] font-bold text-[#0F172A] leading-tight truncate">
                      Stockage Supabase (Photos &amp; Médias)
                    </h2>
                    <p className="text-[10.5px] text-[#64748B] truncate">
                      Bucket « products » · Quota 1 Go
                    </p>
                  </div>
                </div>
              </div>

              {/* Compact Usage + Mini Ring */}
              <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] text-[#64748B] uppercase tracking-wider font-semibold">
                    Espace utilisé
                  </p>
                  <p className="text-base font-extrabold text-[#0F172A] mt-0.5 tnum">
                    {loadingAudit ? '…' : audit?.totalSizeFormatted || '0 Mo'}
                  </p>
                  <p className="text-[10px] text-[#94A3B8] mt-0.5">
                    {audit?.totalFiles || 0} fichiers
                  </p>
                </div>

                <div
                  className="relative flex items-center justify-center shrink-0 w-[54px] h-[54px]"
                  title={`Utilisation : ${formattedPercent} de 1 Go`}
                >
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 56 56">
                    <circle
                      cx="28"
                      cy="28"
                      r={ringRadius}
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="6"
                    />
                    <circle
                      cx="28"
                      cy="28"
                      r={ringRadius}
                      fill="none"
                      stroke={ringColor}
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={strokeDashoffset}
                      className="transition-[stroke-dashoffset] duration-800 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    />
                  </svg>
                  <span className="absolute text-[9.5px] font-bold text-[#0F172A] font-mono">
                    {loadingAudit ? '…' : formattedPercent}
                  </span>
                </div>
              </div>

              {/* Compact 2-cell counters */}
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
                  <p className="text-[10px] text-[#64748B] font-semibold uppercase tracking-wide">
                    Actifs
                  </p>
                  <p className="text-sm font-extrabold text-emerald-600 mt-0.5 tnum">
                    {loadingAudit ? '…' : <AnimatedNumber value={audit?.activeCount || 0} delay={220} triggerKey={motionKey} />}
                  </p>
                </div>
                <div className="p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
                  <p className="text-[10px] text-[#64748B] font-semibold uppercase tracking-wide">
                    Orphelins
                  </p>
                  <p
                    className={`text-sm font-extrabold mt-0.5 tnum ${
                      audit && audit.orphanCount > 0 ? 'text-amber-600' : 'text-emerald-600'
                    }`}
                  >
                    {loadingAudit ? '…' : <AnimatedNumber value={audit?.orphanCount || 0} delay={260} triggerKey={motionKey} />}
                  </p>
                </div>
              </div>

              {/* Client Paperwork Documents Storage Tracker */}
              <div className="px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#475569]">
                  Pièces clients (dossiers)
                </span>
                <span className="text-[11.5px] font-bold text-[#0F172A] tnum">
                  {loadingAudit
                    ? '…'
                    : `${audit?.clientDocsCount || 0} photo(s) · ${audit?.clientDocsSizeFormatted || '0 Ko'}`}
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-[10.5px] text-[#64748B]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Nettoyage automatique lors des suppressions.</span>
              </div>

              <button
                type="button"
                onClick={handleCleanOrphans}
                disabled={cleaning || loadingAudit || (audit?.orphanCount || 0) === 0}
                className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-[background-color,color,transform] duration-150 cursor-pointer active:scale-[0.98] ${
                  audit && audit.orphanCount > 0
                    ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-2xs'
                    : 'bg-[#F1F5F9] text-[#94A3B8] border border-[#E2E8F0] cursor-not-allowed'
                }`}
              >
                {cleaning ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Nettoyage…</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Libérer ({audit?.orphanSizeFormatted || '0 Mo'})</span>
                  </>
                )}
              </button>

              {audit && audit.orphanFiles && audit.orphanFiles.length > 0 && (
                <div className="pt-2.5 border-t border-[#E2E8F0] space-y-1.5">
                  <p className="text-[10.5px] font-semibold text-amber-700 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    <span>{audit.orphanFiles.length} fichier(s) orphelin(s)</span>
                  </p>
                  <div className="max-h-36 overflow-y-auto space-y-1 pr-0.5">
                    {audit.orphanFiles.map((file) => (
                      <div
                        key={file.name}
                        className="flex items-center justify-between text-[10.5px] px-2 py-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg gap-2"
                      >
                        <span className="font-mono text-[#334155] truncate">{file.name}</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteSingleFile(file.name)}
                          className="text-red-600 hover:text-red-700 p-0.5 rounded shrink-0 cursor-pointer"
                          title="Supprimer ce fichier"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
