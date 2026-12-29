'use client';

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';

const Footer = dynamic(
  () => import('@/components/navigation/Footer').then((m) => m.Footer),
  { ssr: true }
);

const WhatsAppButton = dynamic(
  () => import('@/components/common/WhatsAppButton').then((m) => m.WhatsAppButton),
  { ssr: false }
);

const ScrollPopObserver = dynamic(
  () => import('@/components/motion/ScrollPopObserver').then((m) => m.ScrollPopObserver),
  { ssr: false }
);

/**
 * Loads public site chrome only on public marketing pages so /admin and /privilege
 * stay ultra-lightweight on mobile.
 */
export function PublicChrome() {
  const pathname = usePathname();
  if (
    pathname?.startsWith('/admin') ||
    pathname?.startsWith('/car/') ||
    pathname?.startsWith('/c/') ||
    pathname?.startsWith('/carte-fid') ||
    pathname?.startsWith('/privilege')
  ) {
    return null;
  }

  return (
    <>
      <Footer />
      <WhatsAppButton />
      <ScrollPopObserver />
    </>
  );
}
