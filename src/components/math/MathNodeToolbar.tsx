import React from 'react';
import { Pencil } from 'lucide-react';
import { useIframeRectToViewport } from '@/hooks/useFloatingControls';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useEditorStore } from '@/store/editorStore';

interface MathNodeToolbarProps {
  iframeRef: React.RefObject<HTMLIFrameElement>;
}

export const MathNodeToolbar: React.FC<MathNodeToolbarProps> = ({
  iframeRef,
}) => {
  const mode = useEditorStore((s) => s.mode);
  const selectedElement = useEditorStore((s) => s.selectedElement);
  const zoom = useEditorStore((s) => s.zoom);
  const fitToWidth = useEditorStore((s) => s.fitToWidth);
  const openMathEditorForNode = useEditorStore((s) => s.openMathEditorForNode);

  const { isMobile } = useResponsiveLayout();
  const isMathSelected =
    mode === 'edit' && selectedElement?.kind === 'math';
  const anchorRect =
    isMathSelected && selectedElement.kind === 'math'
      ? selectedElement.rect
      : null;

  const effectiveZoom = fitToWidth ? 100 : zoom;
  const point = useIframeRectToViewport(iframeRef, anchorRect, effectiveZoom, {
    toolbarWidth: 210,
    toolbarHeight: 40,
    offset: 10,
  });

  if (!isMathSelected || selectedElement.kind !== 'math') return null;

  const bar = (
    <div
      role="toolbar"
      aria-label="Math equation actions"
      className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 px-2 py-1 text-slate-100 shadow-xl"
    >
      <span className="max-w-[110px] truncate px-1.5 font-mono text-[10px] text-[#38BDF8]">
        {selectedElement.latex}
      </span>
      <div className="h-4 w-px bg-slate-700" />
      <button
        type="button"
        onClick={() =>
          openMathEditorForNode({
            mathId: selectedElement.mathId,
            latex: selectedElement.latex,
            displayMode: selectedElement.displayMode,
          })
        }
        className="flex h-7 items-center gap-1 rounded-lg bg-[#0066FF] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#2D7FF9]"
      >
        <Pencil className="h-3 w-3" />
        Edit LaTeX
      </button>
    </div>
  );

  if (isMobile) {
    return (
      <div className="fixed inset-x-2 bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px))] z-40 flex justify-center">
        <div className="max-w-[calc(100vw-1rem)] overflow-x-auto">{bar}</div>
      </div>
    );
  }

  if (!point.visible) return null;

  return (
    <div
      style={{ transform: `translate3d(${point.x}px, ${point.y}px, 0)` }}
      className="fixed left-0 top-0 z-40 will-change-transform"
    >
      {bar}
    </div>
  );
};
