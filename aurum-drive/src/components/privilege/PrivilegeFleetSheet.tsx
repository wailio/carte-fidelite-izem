'use client'

import React, { useMemo, useState } from 'react'
import {
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Fuel,
  Gauge,
  Phone,
  Settings2,
  Snowflake,
  Users,
} from 'lucide-react'
import { fleet, Vehicle } from '@/content/fleet'

const CATEGORY_TABS = [
  { id: 'all', label: 'Tous' },
  { id: 'premium', label: 'Premium' },
  { id: 'suv', label: 'SUV' },
  { id: 'berline', label: 'Berline' },
  { id: 'compacte', label: 'Compacte' },
  { id: 'economique', label: 'Éco' },
] as const

const CATEGORY_LABELS: Record<string, string> = {
  premium: 'Premium',
  suv: 'SUV',
  berline: 'Berline',
  compacte: 'Compacte',
  economique: 'Économique',
}

export function PrivilegeFleetContent({
  isDark,
  liveAvailability,
  selectedVehicle,
  onSelectVehicle,
  onOpenAssistance,
}: {
  isDark: boolean
  liveAvailability: Record<number, 'available' | 'rented'>
  selectedVehicle: Vehicle | null
  onSelectVehicle: (v: Vehicle | null) => void
  onOpenAssistance: () => void
}) {
  const [category, setCategory] = useState<string>('all')

  const filteredVehicles = useMemo(() => {
    if (category === 'all') return fleet
    return fleet.filter((v) => v.categoryId === category)
  }, [category])

  const getIsAvailable = (v: Vehicle) => {
    const live = liveAvailability[v.id]
    if (live) return live === 'available'
    return v.available
  }

  if (selectedVehicle) {
    const available = getIsAvailable(selectedVehicle)
    const specItems = [
      { label: 'Puissance', value: selectedVehicle.power || '—' },
      { label: '0 à 100 km/h', value: selectedVehicle.zeroToHundred || '—' },
      { label: 'Consommation', value: selectedVehicle.fuel_consumption || '—' },
      { label: 'Coffre', value: selectedVehicle.bootVolume || '—' },
      { label: 'Boîte', value: selectedVehicle.specs.gearbox },
      { label: 'Carburant', value: selectedVehicle.specs.fuel },
      { label: 'Places', value: `${selectedVehicle.specs.seats} places` },
      { label: 'Portes', value: `${selectedVehicle.specs.doors} portes` },
    ]

    return (
      <div className="space-y-4 pb-2">
        <button
          type="button"
          onClick={() => onSelectVehicle(null)}
          className={`inline-flex items-center gap-1 text-[13px] font-semibold -ml-1 py-1 px-1 rounded-lg active:opacity-70 transition-opacity cursor-pointer ${
            isDark ? 'text-[#7AD0DD] hover:text-[#98DCE6]' : 'text-[#0B7584] hover:text-[#09626F]'
          }`}
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Tous les véhicules ({fleet.length})</span>
        </button>

        {/* Vehicle Hero Image */}
        <div
          className={`relative rounded-2xl overflow-hidden border aspect-[16/10] ${
            isDark ? 'bg-[#111215] border-white/[0.08]' : 'bg-[#F3F4F6] border-black/[0.06]'
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selectedVehicle.images[0]}
            alt={selectedVehicle.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
            <span
              className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold backdrop-blur-md ${
                available
                  ? 'bg-emerald-500/90 text-white'
                  : 'bg-amber-500/90 text-white'
              }`}
            >
              {available ? 'Disponible' : 'En location'}
            </span>
            <span className="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-black/55 text-white backdrop-blur-md">
              {CATEGORY_LABELS[selectedVehicle.categoryId] || selectedVehicle.categoryId}
            </span>
          </div>
        </div>

        {/* Title & Summary */}
        <div>
          <p
            className={`text-[11px] font-bold uppercase tracking-wider ${
              isDark ? 'text-[#7E828A]' : 'text-[#6B7280]'
            }`}
          >
            {selectedVehicle.brand}
          </p>
          <h4
            className={`text-[19px] font-extrabold tracking-tight leading-tight mt-0.5 ${
              isDark ? 'text-[#F2F2F7]' : 'text-[#111827]'
            }`}
          >
            {selectedVehicle.name}
          </h4>
          <p
            className={`text-[12.5px] leading-relaxed mt-1.5 ${
              isDark ? 'text-[#B0B3BA]' : 'text-[#4B5563]'
            }`}
          >
            {selectedVehicle.description}
          </p>
        </div>

        {/* Transparent Tarifs */}
        <div
          className={`rounded-2xl border p-3 grid grid-cols-3 gap-2 text-center ${
            isDark
              ? 'bg-[#222428] border-white/[0.06]'
              : 'bg-[#F8FAFC] border-black/[0.05]'
          }`}
        >
          <div>
            <p className={`text-[10px] font-semibold uppercase ${isDark ? 'text-[#7E828A]' : 'text-[#6B7280]'}`}>
              Jour
            </p>
            <p className={`text-[13.5px] font-extrabold mt-0.5 tnum ${isDark ? 'text-[#F2F2F7]' : 'text-[#111827]'}`}>
              {selectedVehicle.pricePerDay.toLocaleString('fr-FR')} DA
            </p>
          </div>
          <div className={`border-x ${isDark ? 'border-white/[0.07]' : 'border-black/[0.06]'}`}>
            <p className={`text-[10px] font-semibold uppercase ${isDark ? 'text-[#7E828A]' : 'text-[#6B7280]'}`}>
              Semaine
            </p>
            <p className={`text-[13.5px] font-extrabold mt-0.5 tnum ${isDark ? 'text-[#F2F2F7]' : 'text-[#111827]'}`}>
              {selectedVehicle.pricePerWeek ? `${selectedVehicle.pricePerWeek.toLocaleString('fr-FR')} DA` : '—'}
            </p>
          </div>
          <div>
            <p className={`text-[10px] font-semibold uppercase ${isDark ? 'text-[#7E828A]' : 'text-[#6B7280]'}`}>
              Mois
            </p>
            <p className={`text-[13.5px] font-extrabold mt-0.5 tnum ${isDark ? 'text-[#F2F2F7]' : 'text-[#111827]'}`}>
              {selectedVehicle.pricePerMonth ? `${selectedVehicle.pricePerMonth.toLocaleString('fr-FR')} DA` : '—'}
            </p>
          </div>
        </div>

        {/* Full Specs Grid */}
        <div>
          <p
            className={`text-[11px] font-bold uppercase tracking-wider mb-2 ${
              isDark ? 'text-[#7E828A]' : 'text-[#6B7280]'
            }`}
          >
            Fiche technique
          </p>
          <div className="grid grid-cols-2 gap-2">
            {specItems.map((spec) => (
              <div
                key={spec.label}
                className={`rounded-xl px-3 py-2 border flex items-center justify-between gap-2 ${
                  isDark
                    ? 'bg-[#222428] border-white/[0.06]'
                    : 'bg-[#F8FAFC] border-black/[0.045]'
                }`}
              >
                <span className={`text-[11px] font-medium ${isDark ? 'text-[#8E929B]' : 'text-[#6B7280]'}`}>
                  {spec.label}
                </span>
                <span className={`text-[11.5px] font-bold tnum ${isDark ? 'text-[#F2F2F7]' : 'text-[#111827]'}`}>
                  {spec.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Features Checklist */}
        <div>
          <p
            className={`text-[11px] font-bold uppercase tracking-wider mb-2 ${
              isDark ? 'text-[#7E828A]' : 'text-[#6B7280]'
            }`}
          >
            Équipements inclus
          </p>
          <div className="flex flex-wrap gap-1.5">
            {selectedVehicle.specs.ac && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                  isDark
                    ? 'bg-[#222428] border-white/[0.07] text-[#E5E7EB]'
                    : 'bg-[#F8FAFC] border-black/[0.06] text-[#111827]'
                }`}
              >
                <Snowflake className="w-3 h-3 text-[#0B7584]" />
                Climatisation
              </span>
            )}
            {selectedVehicle.features.map((feat) => (
              <span
                key={feat}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                  isDark
                    ? 'bg-[#222428] border-white/[0.07] text-[#E5E7EB]'
                    : 'bg-[#F8FAFC] border-black/[0.06] text-[#111827]'
                }`}
              >
                <Check className="w-3 h-3 text-emerald-500" />
                {feat}
              </span>
            ))}
          </div>
        </div>

        {/* Informational Contact CTA (no booking flow yet) */}
        <button
          type="button"
          onClick={onOpenAssistance}
          className={`w-full h-11 rounded-xl text-[13px] font-semibold flex items-center justify-center gap-2 cursor-pointer active:scale-[0.985] transition-transform ${
            isDark
              ? 'bg-[#0B7584] hover:bg-[#0D8494] text-white'
              : 'bg-[#111827] hover:bg-[#1F2937] text-white'
          }`}
        >
          <Phone className="w-4 h-4" />
          Contacter l&apos;agence · Aéroport d&apos;Alger
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-3 pb-2">
      {/* Category Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {CATEGORY_TABS.map((tab) => {
          const active = category === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`px-3 py-1.5 rounded-full text-[11.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                active
                  ? isDark
                    ? 'bg-[#0B7584] text-white'
                    : 'bg-[#111827] text-white'
                  : isDark
                    ? 'bg-[#222428] text-[#B0B3BA] hover:bg-[#2B2E35]'
                    : 'bg-[#F3F4F6] text-[#4B5563] hover:bg-[#E5E7EB]'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Fleet Vehicle Cards */}
      <div className="space-y-2.5">
        {filteredVehicles.map((v) => {
          const available = getIsAvailable(v)
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => onSelectVehicle(v)}
              className={`w-full text-left rounded-2xl border p-2.5 flex items-center gap-3 active:scale-[0.985] transition-transform cursor-pointer ${
                isDark
                  ? 'bg-[#222428] border-white/[0.06] hover:bg-[#272A30]'
                  : 'bg-[#F8FAFC] border-black/[0.05] hover:bg-[#F1F5F9]'
              }`}
            >
              <div
                className={`w-22 h-16 rounded-xl overflow-hidden shrink-0 border ${
                  isDark ? 'bg-[#131417] border-white/[0.07]' : 'bg-white border-black/[0.06]'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={v.images[0]}
                  alt={v.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                  <p
                    className={`text-[13.5px] font-bold truncate ${
                      isDark ? 'text-[#F2F2F7]' : 'text-[#111827]'
                    }`}
                  >
                    {v.name}
                  </p>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold shrink-0 ${
                      available
                        ? isDark
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-emerald-50 text-emerald-700'
                        : isDark
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {available ? 'Disponible' : 'En location'}
                  </span>
                </div>

                <div
                  className={`flex items-center gap-2.5 mt-1 text-[10.5px] flex-wrap ${
                    isDark ? 'text-[#8E929B]' : 'text-[#6B7280]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1">
                    <Settings2 className="w-3 h-3" />
                    {v.specs.gearbox}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Fuel className="w-3 h-3" />
                    {v.specs.fuel}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {v.specs.seats}
                  </span>
                  {v.power && (
                    <span className="inline-flex items-center gap-1">
                      <Gauge className="w-3 h-3" />
                      {v.power}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between mt-1.5">
                  <span
                    className={`text-[12px] font-extrabold tnum ${
                      isDark ? 'text-[#7AD0DD]' : 'text-[#0B7584]'
                    }`}
                  >
                    {v.pricePerDay.toLocaleString('fr-FR')} DA{' '}
                    <span className="text-[10px] font-medium opacity-75">/ jour</span>
                  </span>
                  <ChevronRight
                    className={`w-3.5 h-3.5 ${
                      isDark ? 'text-[#6E727A]' : 'text-[#9CA3AF]'
                    }`}
                  />
                </div>
              </div>
            </button>
          )
        })}
      </div>

      <p
        className={`text-[11px] text-center pt-1 ${
          isDark ? 'text-[#7E828A]' : 'text-[#6B7280]'
        }`}
      >
        Livraison gratuite à l&apos;Aéroport d&apos;Alger · Kilométrage selon votre carte
      </p>
    </div>
  )
}
