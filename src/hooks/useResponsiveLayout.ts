import { useEffect, useState } from 'react';
import type { ViewportTier } from '@/types/editor';

export interface ResponsiveLayoutState {
  tier: ViewportTier;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isTouchDevice: boolean;
  windowWidth: number;
  windowHeight: number;
}

function getLayoutSnapshot(): ResponsiveLayoutState {
  const width = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const height = typeof window !== 'undefined' ? window.innerHeight : 800;
  const tier: ViewportTier =
    width < 768 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop';
  const isTouchDevice =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;

  return {
    tier,
    isMobile: tier === 'mobile',
    isTablet: tier === 'tablet',
    isDesktop: tier === 'desktop',
    isTouchDevice,
    windowWidth: width,
    windowHeight: height,
  };
}

export function useResponsiveLayout(): ResponsiveLayoutState {
  const [layout, setLayout] = useState<ResponsiveLayoutState>(getLayoutSnapshot);

  useEffect(() => {
    const onResize = () => setLayout(getLayoutSnapshot());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return layout;
}
