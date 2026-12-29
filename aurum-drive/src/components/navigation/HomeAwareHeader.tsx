"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

const Header = dynamic(
  () => import("./Header").then((m) => m.Header),
  { ssr: true }
);

/**
 * Renders the Header on every page EXCEPT the homepage.
 * On the homepage the navbar is embedded inside the HeroSection frame.
 */
export function HomeAwareHeader() {
  const pathname = usePathname();
  if (
    pathname === "/" ||
    pathname === "/contact" ||
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/car/") ||
    pathname?.startsWith("/c/") ||
    pathname?.startsWith("/carte-fid") ||
    pathname?.startsWith("/privilege")
  ) {
    return null;
  }
  return <Header />;
}
