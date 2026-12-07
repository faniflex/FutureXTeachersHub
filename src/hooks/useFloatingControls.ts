import { useCallback, useEffect, useState } from 'react';
import type { Rect } from '@/types/editor';
import { clamp } from '@/utils/domHelpers';

export interface ViewportPoint {
  x: number;
  y: number;
  visible: boolean;
}

/**
 * Translates an element rect from inside the zoomed iframe into clamped
 * parent-window fixed coordinates using requestAnimationFrame.
 */
export function useIframeRectToViewport(
  iframeRef: React.RefObject<HTMLIFrameElement>,
  iframeRect: Rect | null,
  zoom: number,
  options: {
    toolbarWidth: number;
    toolbarHeight: number;
    preferBelow?: boolean;
    offset?: number;
  },
): ViewportPoint {
  const [point, setPoint] = useState<ViewportPoint>({
    x: 0,
    y: 0,
    visible: false,
  });

  const compute = useCallback(() => {
    const iframe = iframeRef.current;
    if (!iframe || !iframeRect) {
      setPoint((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }

    const frameBox = iframe.getBoundingClientRect();
    const scale = zoom / 100;

    const absLeft = frameBox.left + iframeRect.left * scale;
    const absTop = frameBox.top + iframeRect.top * scale;
    const absRight = frameBox.left + iframeRect.right * scale;
    const absBottom = frameBox.top + iframeRect.bottom * scale;
    const absWidth = absRight - absLeft;

    // Hide if completely scrolled outside the iframe viewport
    const inFrame =
      absBottom >= frameBox.top &&
      absTop <= frameBox.bottom &&
      absRight >= frameBox.left &&
      absLeft <= frameBox.right;

    if (!inFrame) {
      setPoint((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }

    const gap = options.offset ?? 10;
    const centerX = absLeft + absWidth / 2 - options.toolbarWidth / 2;
    let y = options.preferBelow
      ? absBottom + gap
      : absTop - options.toolbarHeight - gap;

    if (!options.preferBelow && y < 64) {
      y = absBottom + gap;
    } else if (
      options.preferBelow &&
      y + options.toolbarHeight > window.innerHeight - 16
    ) {
      y = absTop - options.toolbarHeight - gap;
    }

    const x = clamp(
      centerX,
      8,
      Math.max(8, window.innerWidth - options.toolbarWidth - 8),
    );
    const clampedY = clamp(
      y,
      60,
      Math.max(60, window.innerHeight - options.toolbarHeight - 12),
    );

    setPoint({ x, y: clampedY, visible: true });
  }, [
    iframeRef,
    iframeRect,
    zoom,
    options.toolbarWidth,
    options.toolbarHeight,
    options.preferBelow,
    options.offset,
  ]);

  useEffect(() => {
    const raf = requestAnimationFrame(compute);
    return () => cancelAnimationFrame(raf);
  }, [compute]);

  useEffect(() => {
    const onViewportChange = () => requestAnimationFrame(compute);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    return () => {
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [compute]);

  return point;
}
