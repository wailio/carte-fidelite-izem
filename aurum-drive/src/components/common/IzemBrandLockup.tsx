"use client";

import React from "react";

interface IzemBrandLockupProps {
  /**
   * Theme variant:
   * - "dark": for dark backgrounds (Hero, Footer, Mobile Drawer, Dark Nav)
   * - "light": for white/light backgrounds (Sticky Header on white pages, Admin)
   * - "auto": dynamically styled
   */
  theme?: "dark" | "light" | "auto";
  /**
   * Size presets tuned to match the exact visual footprint of the previous lockup
   * (trimmed logo native size: 898x253, aspect ratio ~3.55:1):
   * - "sm": ~149x42px (header / admin sidebar)
   * - "md": ~185x52px (hero / footer / admin login)
   * - "lg": ~227x64px (large display)
   */
  size?: "sm" | "md" | "lg";
  /**
   * Kept for backwards API compatibility across call sites.
   */
  showEmblem?: boolean;
  className?: string;
}

export function IzemBrandLockup({
  theme = "dark",
  size = "sm",
  className = "",
}: IzemBrandLockupProps) {
  const height = {
    sm: 42,
    md: 52,
    lg: 64,
  }[size];

  const isLight = theme === "light";

  return (
    <div
      className={`inline-flex items-center select-none group ${className}`}
      style={{ textDecoration: "none" }}
    >
      <img
        src="/images/izem-motors-logo-v2.png"
        alt="IZEM MOTORS"
        width={898}
        height={253}
        loading="eager"
        decoding="async"
        className="w-auto object-contain transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        style={{
          height,
          maxWidth: "100%",
          filter: isLight
            ? "contrast(1.06) brightness(0.95) drop-shadow(0 0.5px 0.75px rgba(15, 23, 42, 0.16))"
            : "brightness(1.42) contrast(1.08) saturate(1.12) drop-shadow(0 2px 6px rgba(0, 0, 0, 0.45))",
          transform: "translateZ(0)",
        }}
      />
    </div>
  );
}
