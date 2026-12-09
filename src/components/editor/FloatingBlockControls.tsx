import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useEditorStore } from '@/store/editorStore';
import { clamp } from '@/utils/domHelpers';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { AddBlockMenuItems } from './AddBlockMenuItems';

interface FloatingBlockControlsProps {
  iframeRef: React.RefObject<HTMLIFrameElement>;
}

export const FloatingBlockControls: React.FC<FloatingBlockControlsProps> = ({
  iframeRef,
}) => {
  const mode = useEditorStore((s) => s.mode);
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const selectedElement = useEditorStore((s) => s.selectedElement);
  const addMenuTarget = useEditorStore((s) => s.addMenuTarget);
  const setAddMenuTarget = useEditorStore((s) => s.setAddMenuTarget);
  const setInsertAnchorBlockId = useEditorStore((s) => s.setInsertAnchorBlockId);
  const sendToIframe = useEditorStore((s) => s.sendToIframe);
  const zoom = useEditorStore((s) => s.zoom);

  const closeInlineMenu = () => {
    setAddMenuTarget(null);
    setInsertAnchorBlockId(null);
    sendToIframe({ type: 'VHE_CLEAR_INSERT_ANCHOR' });
  };
  const fitToWidth = useEditorStore((s) => s.fitToWidth);

  const { isMobile } = useResponsiveLayout();

  const [inlineMenuPos, setInlineMenuPos] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [editingFabOpen, setEditingFabOpen] = useState(false);
  const [editingFabPos, setEditingFabPos] = useState<{
    x: number;
    y: number;
    visible: boolean;
  }>({
    x: 0,
    y: 0,
    visible: false,
  });

  // Position the interactive WordPress-style Add Media menu anchored to the clicked inline (+) button
  useEffect(() => {
    if (!addMenuTarget || mode !== 'edit' || !parsedDoc) {
      setInlineMenuPos(null);
      return;
    }

    const computePos = () => {
      const iframe = iframeRef.current;
      if (!iframe) return;
      const frameBox = iframe.getBoundingClientRect();
      const scale = fitToWidth ? 1 : zoom / 100;

      const menuW = 224;
      const menuH = 330;
      const rawX = frameBox.left + addMenuTarget.buttonRect.left * scale - menuW / 2 + 12;
      let rawY = frameBox.top + addMenuTarget.buttonRect.bottom * scale + 8;

      const bottomReserve = isMobile ? 76 : 16;
      if (rawY + menuH > window.innerHeight - bottomReserve) {
        rawY = frameBox.top + addMenuTarget.buttonRect.top * scale - menuH - 8;
      }

      setInlineMenuPos({
        x: clamp(rawX, 10, Math.max(10, window.innerWidth - menuW - 10)),
        y: clamp(
          rawY,
          60,
          Math.max(60, window.innerHeight - menuH - (isMobile ? 72 : 12)),
        ),
      });
    };

    const raf = requestAnimationFrame(computePos);
    return () => cancelAnimationFrame(raf);
  }, [addMenuTarget, fitToWidth, iframeRef, isMobile, mode, parsedDoc, zoom]);

  // Also show a floating (+) button next to the actively edited block while its inline (+) is hidden
  const editingBlock =
    mode === 'edit' && selectedElement?.kind === 'text' ? selectedElement : null;

  useEffect(() => {
    if (!editingBlock || !parsedDoc || isMobile) {
      setEditingFabPos((p) => (p.visible ? { ...p, visible: false } : p));
      return;
    }

    const raf = requestAnimationFrame(() => {
      const iframe = iframeRef.current;
      if (!iframe) return;
      const frameBox = iframe.getBoundingClientRect();
      const scale = fitToWidth ? 1 : zoom / 100;

      const absRight = frameBox.left + editingBlock.rect.right * scale;
      const absTop = frameBox.top + editingBlock.rect.top * scale;
      const absBottom = frameBox.top + editingBlock.rect.bottom * scale;

      const inView =
        absBottom >= frameBox.top + 8 && absTop <= frameBox.bottom - 8;

      if (!inView) {
        setEditingFabPos((p) => (p.visible ? { ...p, visible: false } : p));
        return;
      }

      const x = clamp(
        absRight - 30,
        frameBox.left + 8,
        Math.min(frameBox.right - 36, window.innerWidth - 38),
      );
      const y = clamp(
        Math.max(absBottom - 14, absTop + 20),
        Math.max(58, frameBox.top + 4),
        Math.min(frameBox.bottom - 34, window.innerHeight - 40),
      );

      setEditingFabPos({ x, y, visible: true });
    });

    return () => cancelAnimationFrame(raf);
  }, [editingBlock, fitToWidth, iframeRef, isMobile, parsedDoc, zoom]);

  if (mode !== 'edit' || !parsedDoc) return null;

  return (
    <>
      {addMenuTarget && inlineMenuPos && (
        <>
          <div
            aria-hidden="true"
            onClick={closeInlineMenu}
            className="fixed inset-0 z-40 bg-transparent"
          />
          <div
            id="addMenu"
            role="menu"
            aria-label="Insert block or media after block"
            style={{
              transform: `translate3d(${inlineMenuPos.x}px, ${inlineMenuPos.y}px, 0)`,
            }}
            className="fixed left-0 top-0 z-50 w-56 rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-2xl animate-in fade-in-0 zoom-in-95 will-change-transform"
          >
            <div className="flex items-center justify-between px-2.5 py-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Insert after &lt;{addMenuTarget.tagName.toLowerCase()}&gt;
              </span>
              <button
                type="button"
                aria-label="Close menu"
                onClick={closeInlineMenu}
                className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <AddBlockMenuItems
              targetBlockId={addMenuTarget.blockId}
              showSubtitles
              role="menuitem"
              onClose={() => setAddMenuTarget(null)}
            />
          </div>
        </>
      )}

      {editingBlock && editingFabPos.visible && !addMenuTarget && (
        <div
          style={{
            transform: `translate3d(${editingFabPos.x}px, ${editingFabPos.y}px, 0)`,
          }}
          className="fixed left-0 top-0 z-40 will-change-transform"
        >
          <Popover open={editingFabOpen} onOpenChange={setEditingFabOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={`Insert block or media after ${editingBlock.tagName.toLowerCase()} block`}
                title="Insert block, image, or audio after this block"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-primary/30 bg-primary text-primary-foreground shadow-md transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <Plus className="h-4 w-4" />
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              side="bottom"
              className="w-56 p-1.5"
              onOpenAutoFocus={(e) => e.preventDefault()}
            >
              <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Insert after &lt;{editingBlock.tagName.toLowerCase()}&gt;
              </div>
              <AddBlockMenuItems
                targetBlockId={editingBlock.blockId}
                onClose={() => setEditingFabOpen(false)}
              />
            </PopoverContent>
          </Popover>
        </div>
      )}
    </>
  );
};
