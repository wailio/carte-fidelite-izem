'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import {
  X,
  Phone,
  MessageCircle,
  Car,
  Plus,
  Minus,
  KeyRound,
  Edit3,
  Award,
  Trash2,
  RotateCw,
  Check,
  Copy,
  Sparkles,
  Loader2,
  Calendar,
  Pencil,
  Star,
  Camera,
  FileCheck2,
  CreditCard,
  IdCard,
  ZoomIn,
  ZoomOut,
  Download,
} from 'lucide-react'
import { PrivilegeCard } from '@/components/privilege/PrivilegeCard'
import {
  PRIVILEGE_LEVEL_ORDER,
  PRIVILEGE_LEVELS,
  PrivilegeLevel,
  formatPhoneTel,
  formatPhoneWhatsApp,
  getLevelProgress,
  resolveLevelAfterPointsChange,
} from '@/lib/privilege-config'
import { usePrivilegeLevels } from '@/hooks/usePrivilegeLevels'
import { invalidateAdminCache } from '@/lib/admin-cache'
import type { AdminClientDetail, PrivilegePointsEntryRecord } from '@/lib/privilege-repo'
import { fleet } from '@/content/fleet'
import { showIosConfirm, showIosToast } from '@/components/ui/ios-dialog'

type ActiveAction =
  | null
  | 'rental'
  | 'points'
  | 'level'
  | 'password'
  | 'edit'

interface ClientDetailDrawerProps {
  clientId: string | null
  onClose: () => void
  onChanged: () => void
}

interface ClientDocumentItem {
  id: string
  url: string
  storageKey: string
  fileName: string
  docType: 'Passeport' | 'Permis' | 'Identité' | 'Autre'
  mimeType: string
  sizeBytes: number
  uploadedAt: string
  uploadedBy: string
}

const MAX_CLIENT_DOCS = 5

function formatBytesFr(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 Ko'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`
  return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} Mo`
}

function formatDateFr(str: string) {
  try {
    const d = new Date(str)
    if (isNaN(d.getTime())) return str
    return d.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return str
  }
}

export function ClientDetailDrawer({
  clientId,
  onClose,
  onChanged,
}: ClientDetailDrawerProps) {
  const [detail, setDetail] = useState<AdminClientDetail | null>(null)
  const [loading, setLoading] = useState(false)
  const [isMounted, setIsMounted] = useState(false)
  const [isActive, setIsActive] = useState(false)
  const closeTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const [cardSide, setCardSide] = useState<'front' | 'back'>('front')
  const [activeAction, setActiveAction] = useState<ActiveAction>('rental')
  const [submitting, setSubmitting] = useState(false)

  // Add rental form state (Points field MUST always stay blank by default!)
  const [carName, setCarName] = useState(fleet[0]?.name || 'Audi A3 Sportback')
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [endDate, setEndDate] = useState(() => {
    const d = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)
    return d.toISOString().slice(0, 10)
  })
  const [rentalAmount, setRentalAmount] = useState('')
  const [rentalPoints, setRentalPoints] = useState('')

  // Adjust points state
  const [ptsDirection, setPtsDirection] = useState<'add' | 'sub'>('add')
  const [ptsValue, setPtsValue] = useState('')
  const [ptsNote, setPtsNote] = useState('')

  // Level change state
  const [selectedLevel, setSelectedLevel] = useState<PrivilegeLevel>('silver')

  // Password reset state
  const [newPassword, setNewPassword] = useState('')
  const [savedPwPreview, setSavedPwPreview] = useState<string | null>(null)
  const [copiedPw, setCopiedPw] = useState(false)

  // Edit client profile state
  const [editFirst, setEditFirst] = useState('')
  const [editLast, setEditLast] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editUsername, setEditUsername] = useState('')
  const [editPastRentals, setEditPastRentals] = useState('0')
  const [editPastSpending, setEditPastSpending] = useState('0')

  // Edit points entry inline
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null)
  const [editingDelta, setEditingDelta] = useState('')
  const [editingNote, setEditingNote] = useState('')

  // Client identity / paperwork documents (max 5 photos per client + Supabase byte tracking)
  const [documents, setDocuments] = useState<ClientDocumentItem[]>([])
  const [docsTotalBytes, setDocsTotalBytes] = useState(0)
  const [docsLoading, setDocsLoading] = useState(false)
  const [docsUploading, setDocsUploading] = useState(false)
  const [docType, setDocType] = useState<ClientDocumentItem['docType']>('Passeport')
  const [docsExpanded, setDocsExpanded] = useState(true)
  const [lightboxDoc, setLightboxDoc] = useState<ClientDocumentItem | null>(null)
  const [lightboxZoomed, setLightboxZoomed] = useState(false)
  const docFileInputRef = React.useRef<HTMLInputElement>(null)
  const docsSectionRef = React.useRef<HTMLDivElement>(null)

  // Live privilege thresholds/benefits (must run unconditionally before any early return)
  const { snapshot: liveSnapshot } = usePrivilegeLevels()

  const loadDocuments = async (id: string) => {
    setDocsLoading(true)
    try {
      const res = await fetch(`/api/admin/privilege/clients/${id}/documents?t=${Date.now()}`, {
        cache: 'no-store',
      })
      if (res.ok) {
        const data = await res.json()
        setDocuments(Array.isArray(data.documents) ? data.documents : [])
        setDocsTotalBytes(Number(data.totalBytes) || 0)
      }
    } catch {
      // ignore initial doc load error
    } finally {
      setDocsLoading(false)
    }
  }

  const loadDetail = async (id: string) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/privilege/clients/${id}?t=${Date.now()}`, {
        cache: 'no-store',
      })
      if (res.ok) {
        const data = await res.json()
        const c = data.client as AdminClientDetail
        setDetail(c)
        setSelectedLevel(c.level)
        setEditFirst(c.firstName)
        setEditLast(c.lastName)
        setEditPhone(c.phone)
        setEditUsername(c.username)
        setEditPastRentals(String(c.pastRentals))
        setEditPastSpending(String(c.pastSpending))
      }
    } finally {
      setLoading(false)
    }
  }

  const handleClose = useCallback(() => {
    setIsActive(false)
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    closeTimerRef.current = setTimeout(() => {
      setIsMounted(false)
      onClose()
    }, 260)
  }, [onClose])

  useEffect(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    if (!clientId) {
      setIsActive(false)
      const t = setTimeout(() => {
        setIsMounted(false)
        setDetail(null)
      }, 260)
      return () => clearTimeout(t)
    }
    setCardSide('front')
    setSavedPwPreview(null)
    setRentalPoints('')
    setRentalAmount('')
    setPtsValue('')
    setPtsNote('')
    setNewPassword('')
    setDocuments([])
    setDocsTotalBytes(0)
    setLightboxDoc(null)
    setLightboxZoomed(false)
    loadDetail(clientId)
    loadDocuments(clientId)
    setIsMounted(true)
    setIsActive(false)
    let raf2 = 0
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setIsActive(true)
      })
    })
    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
    }
  }, [clientId])

  useEffect(() => {
    if (!isMounted) return
    const originalBody = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = originalBody
      window.removeEventListener('keydown', onKey)
    }
  }, [isMounted, handleClose])

  if (!isMounted || typeof document === 'undefined') return null

  const applyClientUpdate = (updated: AdminClientDetail) => {
    setDetail(updated)
    setSelectedLevel(updated.level)
    setEditFirst(updated.firstName)
    setEditLast(updated.lastName)
    setEditPhone(updated.phone)
    setEditUsername(updated.username)
    setEditPastRentals(String(updated.pastRentals))
    setEditPastSpending(String(updated.pastSpending))
    invalidateAdminCache(['dashboard', 'clients', 'activity', 'google-clicks'])
    onChanged()
  }

  async function handleAddRental(e: React.FormEvent) {
    e.preventDefault()
    if (!detail) return
    setSubmitting(true)
    try {
      const res = await fetch(`/api/admin/privilege/clients/${detail.id}/rentals`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          carName,
          startDate,
          endDate,
          amount: Number(rentalAmount) || 0,
          points: rentalPoints.trim() !== '' ? Number(rentalPoints) : null,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        showIosToast(data.error || 'Erreur ajout location', 'error')
        return
      }
      applyClientUpdate(data.client)
      setRentalAmount('')
      setRentalPoints('')
      if (data.autoUpgradedTo) {
        showIosToast(
          `Location ajoutée · Passage automatique en ${PRIVILEGE_LEVELS[data.autoUpgradedTo as PrivilegeLevel].name} !`
        )
      } else {
        showIosToast('Location enregistrée')
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function handleAdjustPoints(e: React.FormEvent) {
    e.preventDefault()
    if (!detail) return
    const rawAbs = Math.abs(Math.trunc(Number(ptsValue) || 0))
    if (rawAbs === 0) {
      showIosToast('Saisissez un nombre de points', 'error')
      return
    }
    const delta = ptsDirection === 'add' ? rawAbs : -rawAbs
    setSubmitting(true)
    try {
      const res = await fetch(`/api/admin/privilege/clients/${detail.id}/points`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delta, note: ptsNote }),
      })
      const data = await res.json()
      if (!res.ok) {
        showIosToast(data.error || 'Erreur ajustement', 'error')
        return
      }
      applyClientUpdate(data.client)
      setPtsValue('')
      setPtsNote('')
      if (data.autoUpgradedTo) {
        showIosToast(
          `Points mis à jour · Passage automatique en ${PRIVILEGE_LEVELS[data.autoUpgradedTo as PrivilegeLevel].name} !`
        )
      } else {
        showIosToast(`Solde mis à jour : ${data.client.pointsBalance} pts`)
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function handleLevelSave(e: React.FormEvent) {
    e.preventDefault()
    if (!detail) return
    setSubmitting(true)
    try {
      const res = await fetch(`/api/admin/privilege/clients/${detail.id}/level`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ level: selectedLevel }),
      })
      const data = await res.json()
      if (!res.ok) {
        showIosToast(data.error || 'Erreur niveau', 'error')
        return
      }
      applyClientUpdate(data.client)
      showIosToast(`Carte passée en ${PRIVILEGE_LEVELS[selectedLevel].name}`)
    } finally {
      setSubmitting(false)
    }
  }

  async function handlePasswordReset(e: React.FormEvent) {
    e.preventDefault()
    if (!detail || newPassword.length < 4) return
    setSubmitting(true)
    try {
      const res = await fetch(`/api/admin/privilege/clients/${detail.id}/password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword }),
      })
      const data = await res.json()
      if (!res.ok) {
        showIosToast(data.error || 'Erreur mot de passe', 'error')
        return
      }
      setSavedPwPreview(newPassword)
      setNewPassword('')
      showIosToast('Nouveau mot de passe enregistré')
      onChanged()
    } finally {
      setSubmitting(false)
    }
  }

  async function handleEditProfile(e: React.FormEvent) {
    e.preventDefault()
    if (!detail) return
    setSubmitting(true)
    try {
      const res = await fetch(`/api/admin/privilege/clients/${detail.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: editFirst,
          lastName: editLast,
          phone: editPhone,
          username: editUsername,
          pastRentals: Number(editPastRentals) || 0,
          pastSpending: Number(editPastSpending) || 0,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        showIosToast(data.error || 'Erreur modification', 'error')
        return
      }
      applyClientUpdate(data.client)
      showIosToast('Profil client mis à jour')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDeleteClient() {
    if (!detail) return
    const ok = await showIosConfirm({
      title: `Supprimer ${detail.fullName} ?`,
      message: `Toutes les locations et l'historique de points de ${detail.memberNumber} seront supprimés définitivement.`,
      confirmText: 'Supprimer',
      isDestructive: true,
    })
    if (!ok) return

    const res = await fetch(`/api/admin/privilege/clients/${detail.id}`, {
      method: 'DELETE',
    })
    if (res.ok) {
      showIosToast('Client supprimé')
      onChanged()
      onClose()
    } else {
      showIosToast('Erreur lors de la suppression', 'error')
    }
  }

  async function handleDeleteRental(rentalId: string, name: string) {
    if (!detail) return
    const ok = await showIosConfirm({
      title: 'Supprimer cette location ?',
      message: `La location "${name}" et les points éventuellement liés seront retirés du solde.`,
      confirmText: 'Supprimer',
      isDestructive: true,
    })
    if (!ok) return

    const res = await fetch(
      `/api/admin/privilege/clients/${detail.id}/rentals?rentalId=${encodeURIComponent(rentalId)}`,
      { method: 'DELETE' }
    )
    const data = await res.json()
    if (res.ok) {
      applyClientUpdate(data.client)
      showIosToast('Location retirée')
    } else {
      showIosToast(data.error || 'Erreur suppression', 'error')
    }
  }

  async function handleUploadDocuments(files: FileList | null) {
    if (!detail || !files || files.length === 0) return
    const remainingSlots = MAX_CLIENT_DOCS - documents.length
    if (remainingSlots <= 0) {
      showIosToast(`Limite atteinte : maximum ${MAX_CLIENT_DOCS} photos par client`, 'error')
      return
    }
    const picked = Array.from(files).slice(0, remainingSlots)
    if (files.length > remainingSlots) {
      showIosToast(`Seules ${remainingSlots} photo(s) supplémentaire(s) autorisée(s) (max ${MAX_CLIENT_DOCS})`, 'error')
    }

    setDocsUploading(true)
    setDocsExpanded(true)
    try {
      for (const file of picked) {
        const fd = new FormData()
        fd.append('file', file)
        fd.append('docType', docType)
        const res = await fetch(`/api/admin/privilege/clients/${detail.id}/documents`, {
          method: 'POST',
          body: fd,
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          showIosToast(data.error || 'Échec du téléversement', 'error')
          break
        }
        setDocuments(Array.isArray(data.documents) ? data.documents : [])
        setDocsTotalBytes(Number(data.totalBytes) || 0)
      }
      invalidateAdminCache(['storage-audit'])
      showIosToast(picked.length > 1 ? 'Pièces ajoutées au dossier ✓' : 'Pièce ajoutée au dossier ✓')
    } finally {
      setDocsUploading(false)
      if (docFileInputRef.current) docFileInputRef.current.value = ''
    }
  }

  async function handleDeleteDocument(doc: ClientDocumentItem) {
    if (!detail) return
    const ok = await showIosConfirm({
      title: 'Supprimer cette pièce ?',
      message: `${doc.docType} (${doc.fileName}) sera supprimé définitivement du stockage Supabase.`,
      confirmText: 'Supprimer',
      isDestructive: true,
    })
    if (!ok) return

    const res = await fetch(
      `/api/admin/privilege/clients/${detail.id}/documents?docId=${encodeURIComponent(doc.id)}`,
      { method: 'DELETE' }
    )
    const data = await res.json().catch(() => ({}))
    if (res.ok) {
      setDocuments(Array.isArray(data.documents) ? data.documents : [])
      setDocsTotalBytes(Number(data.totalBytes) || 0)
      if (lightboxDoc?.id === doc.id) {
        setLightboxDoc(null)
        setLightboxZoomed(false)
      }
      invalidateAdminCache(['storage-audit'])
      showIosToast('Pièce supprimée du dossier')
    } else {
      showIosToast(data.error || 'Erreur suppression', 'error')
    }
  }

  async function handleSaveEntryEdit(entry: PrivilegePointsEntryRecord) {
    if (!detail) return
    const parsedDelta = Math.trunc(Number(editingDelta))
    if (isNaN(parsedDelta)) {
      showIosToast('Valeur invalide', 'error')
      return
    }
    const res = await fetch(`/api/admin/privilege/clients/${detail.id}/points`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entryId: entry.id,
        delta: parsedDelta,
        note: editingNote,
      }),
    })
    const data = await res.json()
    if (res.ok) {
      applyClientUpdate(data.client)
      setEditingEntryId(null)
      showIosToast('Écriture de points mise à jour')
    } else {
      showIosToast(data.error || 'Erreur mise à jour', 'error')
    }
  }

  async function handleDeleteEntry(entry: PrivilegePointsEntryRecord) {
    if (!detail) return
    const ok = await showIosConfirm({
      title: 'Supprimer cette ligne de points ?',
      message: `L'écriture (${entry.delta >= 0 ? '+' : ''}${entry.delta} pts) sera supprimée et le solde recalculé.`,
      confirmText: 'Supprimer',
      isDestructive: true,
    })
    if (!ok) return

    const res = await fetch(
      `/api/admin/privilege/clients/${detail.id}/points?entryId=${encodeURIComponent(entry.id)}`,
      { method: 'DELETE' }
    )
    const data = await res.json()
    if (res.ok) {
      applyClientUpdate(data.client)
      showIosToast('Écriture supprimée')
    } else {
      showIosToast(data.error || 'Erreur suppression', 'error')
    }
  }

  // Live previews BEFORE saving points
  const rentalPtsParsed =
    rentalPoints.trim() !== '' ? Math.trunc(Number(rentalPoints)) : null
  const rentalNewBalance =
    detail && rentalPtsParsed !== null && !isNaN(rentalPtsParsed)
      ? detail.pointsBalance + rentalPtsParsed
      : null
  const rentalAutoLevel =
    detail && rentalNewBalance !== null
      ? resolveLevelAfterPointsChange({
          currentLevel: detail.level,
          newBalance: rentalNewBalance,
          manualLevel: detail.manualLevel,
          snapshot: liveSnapshot,
        })
      : null

  const adjustAbs = Math.abs(Math.trunc(Number(ptsValue) || 0))
  const adjustSigned = ptsValue.trim() !== '' && adjustAbs > 0
    ? ptsDirection === 'add'
      ? adjustAbs
      : -adjustAbs
    : null
  const adjustNewBalance =
    detail && adjustSigned !== null ? detail.pointsBalance + adjustSigned : null
  const adjustAutoLevel =
    detail && adjustNewBalance !== null
      ? resolveLevelAfterPointsChange({
          currentLevel: detail.level,
          newBalance: adjustNewBalance,
          manualLevel: detail.manualLevel,
          snapshot: liveSnapshot,
        })
      : null

  const progress = detail ? getLevelProgress(detail.level, detail.pointsBalance, liveSnapshot) : null

  return createPortal(
    <div
      className="fixed inset-0 z-[9990] overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Détail du client fidèle"
    >
      {/* Full-viewport iOS blurred & dimmed backdrop covering sidebar, headers, and content */}
      <div
        className={`fixed inset-0 transition-opacity ease-out cursor-pointer ${
          isActive ? 'duration-280 opacity-100' : 'duration-220 opacity-0'
        }`}
        style={{
          backgroundColor: 'rgba(15, 23, 42, 0.48)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
        }}
        onClick={handleClose}
      />

      {/* Right-Side Slide-Over Panel matching Locations en cours with smooth iOS spring curve */}
      <div
        className={`fixed inset-y-0 right-0 z-[9991] max-w-full flex w-full sm:max-w-xl md:max-w-2xl transition-transform ease-[cubic-bezier(0.32,0.72,0,1)] ${
          isActive ? 'duration-[340ms] translate-x-0' : 'duration-[240ms] translate-x-full'
        }`}
        style={{ willChange: 'transform' }}
      >
        <style>{`
          @keyframes privTabFade {
            from { opacity: 0; transform: translateY(6px) scale(0.99); }
            to { opacity: 1; transform: translateY(0) scale(1); }
          }
          @media (prefers-reduced-motion: reduce) {
            .priv-tab-enter { animation: none !important; }
          }
        `}</style>
        <div
          className="w-full h-full bg-white border-l border-slate-200/90 shadow-[-24px_0_60px_-15px_rgba(0,0,0,0.3)] flex flex-col overflow-hidden text-slate-900 overscroll-contain"
          style={{ overscrollBehavior: 'contain' }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Drawer Top Bar matching Locations en cours */}
          <div className="p-4 sm:px-6 sm:py-4 border-b border-slate-200/80 bg-white/95 backdrop-blur-md flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="min-w-0">
                <p className="text-[11px] font-mono font-bold text-slate-400 m-0">
                  {detail?.memberNumber || 'Chargement...'}
                </p>
                <h2 className="text-[16px] font-extrabold text-slate-900 truncate m-0">
                  {detail?.fullName || 'Dossier client'}
                </h2>
              </div>

              {detail && (
                <button
                  type="button"
                  onClick={() => {
                    if (documents.length >= MAX_CLIENT_DOCS) {
                      setDocsExpanded(true)
                      docsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                      showIosToast(`Maximum ${MAX_CLIENT_DOCS} photos atteint`, 'info')
                    } else {
                      docFileInputRef.current?.click()
                    }
                  }}
                  title="Ajouter des photos de pièces (Passeport, Permis, ID) — max 5"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer shrink-0 ${
                    documents.length >= MAX_CLIENT_DOCS
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-[#F1F5F9] hover:bg-[#E2E8F0] border-slate-200/80 text-slate-800'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5 text-[#0B7584]" />
                  <span>Pièces</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-white text-[10px] font-extrabold text-slate-700 border border-slate-200/70 tnum">
                    {documents.length}/{MAX_CLIENT_DOCS}
                  </span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {detail && (
                <>
                  <a
                    href={`https://wa.me/${formatPhoneWhatsApp(detail.phone)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">WhatsApp</span>
                  </a>
                  <a
                    href={formatPhoneTel(detail.phone)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </a>
                </>
              )}
              <button
                type="button"
                onClick={handleClose}
                aria-label="Fermer le panneau"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto bg-[#F8FAFC] p-4 sm:p-6 space-y-4">
          {loading && !detail ? (
            <div className="space-y-4">
              <div className="h-36 rounded-2xl bg-white animate-pulse" />
              <div className="h-48 rounded-2xl bg-white animate-pulse" />
            </div>
          ) : detail ? (
            <>
              {/* Summary Header Card */}
              <div className="bg-white rounded-2xl border border-black/[0.06] p-4 shadow-2xs flex flex-col sm:flex-row items-center gap-4">
                <div className="w-36 shrink-0 flex flex-col items-center gap-1.5">
                  <PrivilegeCard level={detail.level} variant="medium" side={cardSide} />
                  <button
                    type="button"
                    onClick={() => setCardSide(cardSide === 'front' ? 'back' : 'front')}
                    className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <RotateCw className="w-2.5 h-2.5" />
                    {cardSide === 'front' ? 'Verso' : 'Recto'}
                  </button>
                </div>

                <div className="flex-1 min-w-0 w-full space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="px-2.5 py-0.5 rounded-full text-xs font-bold"
                      style={{
                        background: PRIVILEGE_LEVELS[detail.level].colors.badgeBg,
                        color: PRIVILEGE_LEVELS[detail.level].colors.badgeText,
                        border: `1px solid ${PRIVILEGE_LEVELS[detail.level].colors.badgeBorder}`,
                      }}
                    >
                      Niveau {PRIVILEGE_LEVELS[detail.level].name}
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      @{detail.username}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 rounded-xl p-2 border border-slate-100 tnum">
                    <div>
                      <div className="text-[10px] text-slate-400 font-semibold uppercase">
                        Points
                      </div>
                      <div className="text-[16px] font-extrabold text-slate-900">
                        {detail.pointsBalance}
                      </div>
                    </div>
                    <div className="border-x border-slate-200/70">
                      <div className="text-[10px] text-slate-400 font-semibold uppercase">
                        Locations
                      </div>
                      <div className="text-[16px] font-extrabold text-slate-900">
                        {detail.rentalsCount}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-semibold uppercase">
                        Dépensé
                      </div>
                      <div className="text-[13px] font-extrabold text-slate-900 leading-tight mt-0.5">
                        {detail.totalSpent.toLocaleString('fr-FR')} DA
                      </div>
                    </div>
                  </div>

                  {progress && (
                    <div>
                      <div className="flex justify-between text-[11px] font-medium text-slate-500 mb-1">
                        <span>{progress.headlineStatus}</span>
                        {progress.nextThreshold && (
                          <span className="tnum">
                            {detail.pointsBalance} / {progress.nextThreshold}
                          </span>
                        )}
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${progress.progressPercent}%`,
                            background: PRIVILEGE_LEVELS[detail.level].colors.donutHex,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Google Review Intent / Status Card */}
              <div className="bg-white rounded-2xl border border-black/[0.06] px-4 py-3 shadow-2xs flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200/70 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[12.5px] font-bold text-slate-900">
                        Avis Google
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                          detail.googleReviewStatus === 'declared_published'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : detail.googleReviewStatus === 'clicked'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : detail.googleReviewStatus === 'private_feedback'
                                ? 'bg-slate-100 text-slate-700 border-slate-200'
                                : 'bg-slate-50 text-slate-400 border-slate-200/70'
                        }`}
                      >
                        {detail.googleReviewStatus === 'declared_published'
                          ? 'Déclaré publié par le client'
                          : detail.googleReviewStatus === 'clicked'
                            ? 'Lien Google ouvert'
                            : detail.googleReviewStatus === 'private_feedback'
                              ? 'Retour privé agence'
                              : 'Pas encore laissé'}
                      </span>
                      {detail.googleReviewRating ? (
                        <span className="text-[11px] font-bold text-amber-700 tnum">
                          {detail.googleReviewRating}/5★
                        </span>
                      ) : null}
                    </div>
                    {detail.googleReviewComment && (
                      <p className="text-[11.5px] text-slate-600 mt-1 break-words">
                        « {detail.googleReviewComment} »
                      </p>
                    )}
                  </div>
                </div>
                {detail.googleReviewUpdatedAt && (
                  <span className="text-[10.5px] text-slate-400 shrink-0 tnum">
                    {new Date(detail.googleReviewUpdatedAt).toLocaleDateString('fr-FR', {
                      day: '2-digit',
                      month: 'short',
                    })}
                  </span>
                )}
              </div>

              {/* Identity & Paperwork Photos Card (Apple iOS Quick Look style, max 5 photos, Supabase size tracked) */}
              <div
                ref={docsSectionRef}
                className="bg-white rounded-2xl border border-black/[0.06] p-4 shadow-2xs space-y-3"
              >
                <input
                  ref={docFileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleUploadDocuments(e.target.files)}
                />

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setDocsExpanded((v) => !v)}
                    className="flex items-center gap-2.5 text-left cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-xl bg-[#EBF8FB] border border-[#B3DFE8] text-[#0B7584] flex items-center justify-center shrink-0">
                      <FileCheck2 className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-bold text-slate-900">
                          Pièces &amp; Documents
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[10.5px] font-bold text-slate-700 tnum">
                          {documents.length}/{MAX_CLIENT_DOCS}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 tnum">
                        {docsTotalBytes > 0
                          ? `Stockage Supabase : ${formatBytesFr(docsTotalBytes)}`
                          : 'Passeport · Permis de conduire · Carte nationale'}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <select
                      aria-label="Type de document"
                      value={docType}
                      onChange={(e) => setDocType(e.target.value as ClientDocumentItem['docType'])}
                      className="h-8 px-2 rounded-lg bg-[#F8FAFC] border border-slate-200 text-[11px] font-semibold text-slate-700 outline-none cursor-pointer"
                    >
                      <option value="Passeport">Passeport</option>
                      <option value="Permis">Permis</option>
                      <option value="Identité">Identité</option>
                      <option value="Autre">Autre</option>
                    </select>

                    <button
                      type="button"
                      disabled={docsUploading || documents.length >= MAX_CLIENT_DOCS}
                      onClick={() => docFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] disabled:opacity-45 text-white text-[11.5px] font-semibold transition-colors cursor-pointer shrink-0"
                    >
                      {docsUploading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      <span>{documents.length >= MAX_CLIENT_DOCS ? 'Complet (5/5)' : 'Ajouter'}</span>
                    </button>
                  </div>
                </div>

                {docsExpanded && (
                  docsLoading ? (
                    <div className="grid grid-cols-3 gap-2">
                      <div className="h-20 rounded-xl bg-slate-100 animate-pulse" />
                      <div className="h-20 rounded-xl bg-slate-100 animate-pulse" />
                      <div className="h-20 rounded-xl bg-slate-100 animate-pulse" />
                    </div>
                  ) : documents.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => docFileInputRef.current?.click()}
                      className="w-full rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC]/80 hover:bg-slate-50 p-3 transition-colors cursor-pointer text-left"
                    >
                      <div className="grid grid-cols-3 gap-2 mb-2.5">
                        {[
                          { label: 'Passeport', icon: IdCard },
                          { label: 'Permis', icon: Car },
                          { label: 'Identité', icon: CreditCard },
                        ].map((slot) => {
                          const Icon = slot.icon
                          return (
                            <div
                              key={slot.label}
                              className="rounded-lg bg-white border border-slate-200/75 p-2 flex flex-col items-center justify-center gap-1 text-slate-400"
                            >
                              <Icon className="w-4 h-4 text-[#0B7584]/65" strokeWidth={1.6} />
                              <span className="text-[10px] font-semibold text-slate-500">
                                {slot.label}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                      <p className="text-[11px] font-medium text-slate-500 text-center">
                        Cliquez pour importer jusqu&apos;à {MAX_CLIENT_DOCS} photos (passeport, permis, carte ID)
                      </p>
                    </button>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="group relative rounded-xl overflow-hidden border border-slate-200/80 bg-slate-100 aspect-[4/3]"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setLightboxDoc(doc)
                              setLightboxZoomed(false)
                            }}
                            className="w-full h-full block cursor-pointer focus:outline-none"
                            aria-label={`Aperçu ${doc.docType}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={doc.url}
                              alt={`${doc.docType} - ${doc.fileName}`}
                              className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                            />
                          </button>

                          <span className="pointer-events-none absolute left-1 bottom-1 px-1.5 py-0.5 rounded bg-black/65 backdrop-blur-xs text-[9px] font-bold text-white">
                            {doc.docType}
                          </span>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              void handleDeleteDocument(doc)
                            }}
                            aria-label={`Supprimer ${doc.docType}`}
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 hover:bg-red-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )
                )}
              </div>

              {/* Action Tabs */}
              <div className="bg-white rounded-2xl border border-black/[0.06] overflow-hidden shadow-2xs">
                <div className="p-2 bg-slate-50/80 border-b border-slate-100 flex flex-wrap items-center gap-1">
                  {(
                    [
                      { id: 'rental', label: 'Location', icon: Car },
                      { id: 'points', label: 'Ajuster points', icon: Plus },
                      { id: 'level', label: 'Carte', icon: Award },
                      { id: 'password', label: 'Mot de passe', icon: KeyRound },
                      { id: 'edit', label: 'Modifier', icon: Edit3 },
                    ] as const
                  ).map((act) => {
                    const active = activeAction === act.id
                    const Icon = act.icon
                    return (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() =>
                          setActiveAction(active ? null : act.id)
                        }
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11.5px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
                          active
                            ? 'bg-[#0F172A] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-200/70'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{act.label}</span>
                      </button>
                    )
                  })}
                </div>

                {/* Smooth Animated Action Body (open, switch, and close collapse cleanly) */}
                <div
                  className="grid transition-[grid-template-rows,opacity] duration-[280ms] ease-[cubic-bezier(0.32,0.72,0,1)]"
                  style={{
                    gridTemplateRows: activeAction ? '1fr' : '0fr',
                    opacity: activeAction ? 1 : 0,
                  }}
                >
                  <div className="overflow-hidden min-h-0">
                    {activeAction && (
                      <div
                        key={activeAction}
                        className="priv-tab-enter"
                        style={{
                          animation:
                            'privTabFade 240ms cubic-bezier(0.32, 0.72, 0, 1) both',
                        }}
                      >
                {activeAction === 'rental' && (
                  <form onSubmit={handleAddRental} className="p-4 space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Véhicule loué
                      </label>
                      <select
                        value={carName}
                        onChange={(e) => setCarName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[13px] text-slate-900 bg-white focus:outline-none focus:border-slate-900"
                      >
                        {fleet.map((v) => (
                          <option key={v.id} value={v.name}>
                            {v.name}
                          </option>
                        ))}
                        <option value="Autre véhicule">Autre véhicule</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Date de départ
                        </label>
                        <input
                          type="date"
                          required
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[12.5px] text-slate-900 focus:outline-none focus:border-slate-900 tnum"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Date de retour
                        </label>
                        <input
                          type="date"
                          required
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[12.5px] text-slate-900 focus:outline-none focus:border-slate-900 tnum"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Montant encaissé (DA)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          required
                          value={rentalAmount}
                          onChange={(e) => setRentalAmount(e.target.value)}
                          placeholder="Ex : 85000"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[13px] text-slate-900 focus:outline-none focus:border-slate-900 tnum"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Points (saisie manuelle)
                        </label>
                        <input
                          type="number"
                          value={rentalPoints}
                          onChange={(e) => setRentalPoints(e.target.value)}
                          placeholder="Laisser vide ou saisir"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[13px] text-slate-900 focus:outline-none focus:border-slate-900 tnum"
                        />
                      </div>
                    </div>

                    {rentalNewBalance !== null && (
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs tnum">
                        <span className="text-slate-600 font-medium">
                          Solde après validation :
                        </span>
                        <span className="font-extrabold text-slate-900">
                          {detail.pointsBalance} → {rentalNewBalance} pts
                          {rentalAutoLevel?.direction === 'up' && (
                            <span className="ml-2 text-emerald-700 font-bold">
                              (Passera {PRIVILEGE_LEVELS[rentalAutoLevel.nextLevel].name})
                            </span>
                          )}
                        </span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Enregistrer la location</span>
                    </button>
                  </form>
                )}

                {activeAction === 'points' && (
                  <form onSubmit={handleAdjustPoints} className="p-4 space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPtsDirection('add')}
                        className={`py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                          ptsDirection === 'add'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Ajouter (+)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPtsDirection('sub')}
                        className={`py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                          ptsDirection === 'sub'
                            ? 'bg-red-600 text-white border-red-600'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                        Retirer (−)
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Points à {ptsDirection === 'add' ? 'ajouter' : 'retirer'}
                        </label>
                        <input
                          type="number"
                          min={1}
                          required
                          value={ptsValue}
                          onChange={(e) => setPtsValue(e.target.value)}
                          placeholder="Ex : 120"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[13px] text-slate-900 focus:outline-none focus:border-slate-900 tnum"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Motif / Note
                        </label>
                        <input
                          type="text"
                          value={ptsNote}
                          onChange={(e) => setPtsNote(e.target.value)}
                          placeholder="Ex : Bonus fidélité"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[13px] text-slate-900 focus:outline-none focus:border-slate-900"
                        />
                      </div>
                    </div>

                    {adjustNewBalance !== null && (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs tnum">
                        <span className="text-slate-600 font-medium">
                          Aperçu avant enregistrement :
                        </span>
                        <span className="font-extrabold text-slate-900">
                          {detail.pointsBalance} → {adjustNewBalance} pts
                          {adjustAutoLevel?.direction === 'up' && (
                            <span className="ml-2 text-emerald-700 font-bold">
                              (Passera {PRIVILEGE_LEVELS[adjustAutoLevel.nextLevel].name})
                            </span>
                          )}
                        </span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Confirmer l&apos;ajustement</span>
                    </button>
                  </form>
                )}

                {activeAction === 'level' && (
                  <form onSubmit={handleLevelSave} className="p-4 space-y-3">
                    <p className="text-xs text-slate-500 m-0">
                      Le niveau évolue automatiquement à 300 pts (Gold) et 500 pts (Platinum). Vous pouvez également forcer un changement ici.
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {PRIVILEGE_LEVEL_ORDER.map((lvl) => {
                        const def = PRIVILEGE_LEVELS[lvl]
                        const selected = selectedLevel === lvl
                        return (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => setSelectedLevel(lvl)}
                            className="py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5"
                            style={{
                              background: selected ? '#0F172A' : '#FFFFFF',
                              color: selected ? '#FFFFFF' : '#334155',
                              borderColor: selected ? '#0F172A' : '#E2E8F0',
                            }}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ background: def.colors.donutHex }}
                            />
                            <span>{def.name}</span>
                          </button>
                        )
                      })}
                    </div>
                    <button
                      type="submit"
                      disabled={submitting || selectedLevel === detail.level}
                      className="w-full py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                    >
                      Appliquer le niveau {PRIVILEGE_LEVELS[selectedLevel].name}
                    </button>
                  </form>
                )}

                {activeAction === 'password' && (
                  <form onSubmit={handlePasswordReset} className="p-4 space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Nouveau mot de passe pour @{detail.username}
                      </label>
                      <input
                        type="text"
                        required
                        minLength={4}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Au moins 4 caractères"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[13px] font-mono text-slate-900 focus:outline-none focus:border-slate-900"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting || newPassword.length < 4}
                      className="w-full py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                    >
                      Enregistrer le nouveau mot de passe
                    </button>

                    {savedPwPreview && (
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                        <div className="text-xs text-emerald-900">
                          <span className="font-semibold">Mot de passe mis à jour : </span>
                          <code className="font-mono font-bold">{savedPwPreview}</code>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const origin =
                              typeof window !== 'undefined'
                                ? window.location.origin
                                : 'https://izem-carte-fidelite.vercel.app'
                            const txt = `Nom d'utilisateur: ${detail.username}\n\nMot de passe: ${savedPwPreview}\n\nLien: ${origin}/carte-fid`
                            navigator.clipboard?.writeText(txt).catch(() => {})
                            setCopiedPw(true)
                            setTimeout(() => setCopiedPw(false), 2000)
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-xs font-bold text-emerald-800 cursor-pointer"
                        >
                          {copiedPw ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          {copiedPw ? 'Copié' : 'Copier'}
                        </button>
                      </div>
                    )}
                  </form>
                )}

                {activeAction === 'edit' && (
                  <form onSubmit={handleEditProfile} className="p-4 space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Prénom
                        </label>
                        <input
                          type="text"
                          required
                          value={editFirst}
                          onChange={(e) => setEditFirst(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[13px] text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Nom
                        </label>
                        <input
                          type="text"
                          required
                          value={editLast}
                          onChange={(e) => setEditLast(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[13px] text-slate-900"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Téléphone
                        </label>
                        <input
                          type="tel"
                          required
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[13px] text-slate-900 tnum"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Identifiant
                        </label>
                        <input
                          type="text"
                          required
                          value={editUsername}
                          onChange={(e) => setEditUsername(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[13px] font-mono text-slate-900"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Locations passées
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editPastRentals}
                          onChange={(e) => setEditPastRentals(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[13px] text-slate-900 tnum"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Déjà dépensé (DA)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editPastSpending}
                          onChange={(e) => setEditPastSpending(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[13px] text-slate-900 tnum"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 gap-2">
                      <button
                        type="button"
                        onClick={handleDeleteClient}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Supprimer
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                      >
                        Enregistrer
                      </button>
                    </div>
                  </form>
                )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Rental History Section */}
              <div className="bg-white rounded-2xl border border-black/[0.06] p-4 shadow-2xs">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-[13px] font-bold text-slate-900 m-0">
                    Historique des locations ({detail.rentals.length})
                  </h3>
                  {detail.pastRentals > 0 && (
                    <span className="text-[11px] text-slate-400 tnum">
                      + {detail.pastRentals} antérieure{detail.pastRentals > 1 ? 's' : ''}
                    </span>
                  )}
                </div>

                {detail.rentals.length === 0 ? (
                  <p className="text-xs text-slate-400 m-0">
                    Aucune location enregistrée depuis la création de la carte.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {detail.rentals.map((r) => (
                      <div
                        key={r.id}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold text-slate-900 truncate m-0">
                            {r.carName}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 tnum m-0">
                            <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>
                              {formatDateFr(r.startDate)} → {formatDateFr(r.endDate)}
                            </span>
                            <span>·</span>
                            <strong className="text-slate-700">
                              {r.amount.toLocaleString('fr-FR')} DA
                            </strong>
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {r.pointsDelta !== null && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 tnum">
                              {r.pointsDelta >= 0 ? `+${r.pointsDelta}` : r.pointsDelta} pts
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteRental(r.id, r.carName)}
                            aria-label="Supprimer cette location"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Points Ledger History (Editable & Deletable) */}
              <div className="bg-white rounded-2xl border border-black/[0.06] p-4 shadow-2xs">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-[13px] font-bold text-slate-900 m-0">
                    Journal des points ({detail.pointsEntries.length})
                  </h3>
                  <span className="text-xs font-extrabold text-slate-900 tnum">
                    Solde : {detail.pointsBalance} pts
                  </span>
                </div>

                {detail.pointsEntries.length === 0 ? (
                  <p className="text-xs text-slate-400 m-0">Aucune écriture de points.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {detail.pointsEntries.map((entry) => {
                      const isEditing = editingEntryId === entry.id
                      return (
                        <div key={entry.id} className="py-2.5 first:pt-0 last:pb-0">
                          {isEditing ? (
                            <div className="space-y-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                              <div className="grid grid-cols-3 gap-2">
                                <input
                                  type="number"
                                  value={editingDelta}
                                  onChange={(e) => setEditingDelta(e.target.value)}
                                  className="col-span-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold bg-white tnum"
                                />
                                <input
                                  type="text"
                                  value={editingNote}
                                  onChange={(e) => setEditingNote(e.target.value)}
                                  className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                                />
                              </div>
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingEntryId(null)}
                                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-600 cursor-pointer"
                                >
                                  Annuler
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveEntryEdit(entry)}
                                  className="px-3 py-1 rounded-lg bg-[#0F172A] text-white text-[11px] font-semibold cursor-pointer"
                                >
                                  Enregistrer
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-[12.5px] font-medium text-slate-800 leading-snug m-0">
                                  {entry.note}
                                </p>
                                <p className="text-[10.5px] text-slate-400 mt-0.5 m-0 tnum">
                                  {formatDateFr(entry.createdAt)} · @{entry.createdBy}
                                </p>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold tnum ${
                                    entry.delta >= 0
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-red-50 text-red-700 border border-red-200'
                                  }`}
                                >
                                  {entry.delta >= 0 ? `+${entry.delta}` : entry.delta} pts
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingEntryId(entry.id)
                                    setEditingDelta(String(entry.delta))
                                    setEditingNote(entry.note)
                                  }}
                                  aria-label="Modifier l'écriture"
                                  className="p-1 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteEntry(entry)}
                                  aria-label="Supprimer l'écriture"
                                  className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </>
          ) : null}
          </div>
        </div>
      </div>

      {/* Apple Quick Look Document Lightbox */}
      {lightboxDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Aperçu ${lightboxDoc.docType}`}
          onClick={() => {
            setLightboxDoc(null)
            setLightboxZoomed(false)
          }}
          className="fixed inset-0 z-[9999] bg-black/88 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6"
        >
          <div
            className="flex items-center justify-between gap-3 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-white/15 text-[11px] font-bold">
                  {lightboxDoc.docType}
                </span>
                <span className="text-xs font-mono text-white/70 tnum">
                  {formatBytesFr(lightboxDoc.sizeBytes)}
                </span>
              </div>
              <p className="text-xs text-white/80 truncate mt-1">
                {lightboxDoc.fileName} · {formatDateFr(lightboxDoc.uploadedAt)}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLightboxZoomed((z) => !z)}
                aria-label={lightboxZoomed ? 'Dézoomer' : 'Zoomer'}
                className="w-9 h-9 rounded-full bg-white/12 hover:bg-white/22 flex items-center justify-center text-white cursor-pointer"
              >
                {lightboxZoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
              </button>
              <a
                href={lightboxDoc.url}
                download={lightboxDoc.fileName}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Télécharger"
                className="w-9 h-9 rounded-full bg-white/12 hover:bg-white/22 flex items-center justify-center text-white"
              >
                <Download className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => void handleDeleteDocument(lightboxDoc)}
                aria-label="Supprimer la pièce"
                className="w-9 h-9 rounded-full bg-red-500/20 hover:bg-red-600 flex items-center justify-center text-white cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setLightboxDoc(null)
                  setLightboxZoomed(false)
                }}
                aria-label="Fermer l'aperçu"
                className="w-9 h-9 rounded-full bg-white/18 hover:bg-white/28 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            className="flex-1 min-h-0 flex items-center justify-center overflow-auto py-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxDoc.url}
              alt={`${lightboxDoc.docType} - ${lightboxDoc.fileName}`}
              onClick={() => setLightboxZoomed((z) => !z)}
              className={`max-h-full max-w-full rounded-2xl object-contain shadow-2xl transition-transform duration-200 cursor-zoom-in ${
                lightboxZoomed ? 'scale-150 cursor-zoom-out' : 'scale-100'
              }`}
            />
          </div>
        </div>
      )}
    </div>,
    document.body
  )
}
