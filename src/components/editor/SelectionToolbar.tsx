import React, { useState } from 'react';
import {
  Bold,
  Check,
  Italic,
  Link2,
  Subscript,
  Superscript,
  Underline,
  Unlink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useIframeRectToViewport } from '@/hooks/useFloatingControls';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useEditorStore } from '@/store/editorStore';
import { cn } from '@/utils/cn';

interface SelectionToolbarProps {
  iframeRef: React.RefObject<HTMLIFrameElement>;
}

export const SelectionToolbar: React.FC<SelectionToolbarProps> = ({
  iframeRef,
}) => {
  const mode = useEditorStore((s) => s.mode);
  const activeSection = useEditorStore((s) => s.activeSection);
  const isEquationBuilderOpen = useEditorStore((s) => s.isEquationBuilderOpen);
  const selectedElement = useEditorStore((s) => s.selectedElement);
  const zoom = useEditorStore((s) => s.zoom);
  const fitToWidth = useEditorStore((s) => s.fitToWidth);
  const sendToIframe = useEditorStore((s) => s.sendToIframe);

  const { isMobile } = useResponsiveLayout();
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');

  const isTextActive =
    activeSection === 'editor' &&
    !isEquationBuilderOpen &&
    mode === 'edit' &&
    selectedElement?.kind === 'text';

  const anchorRect =
    isTextActive && selectedElement.kind === 'text'
      ? selectedElement.selectionRect ?? selectedElement.rect
      : null;

  const effectiveZoom = fitToWidth ? 100 : zoom;
  const point = useIframeRectToViewport(iframeRef, anchorRect, effectiveZoom, {
    toolbarWidth: 296,
    toolbarHeight: 42,
    offset: 10,
  });

  if (!isTextActive || selectedElement.kind !== 'text') return null;

  const { formats } = selectedElement;

  const apply = (
    command:
      | 'bold'
      | 'italic'
      | 'underline'
      | 'subscript'
      | 'superscript'
      | 'unlink',
  ) => {
    sendToIframe({ type: 'VHE_APPLY_FORMAT', command });
  };

  const applyLink = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = linkUrl.trim();
    if (!cleaned) return;
    sendToIframe({ type: 'VHE_APPLY_FORMAT', command: 'link', href: cleaned });
    setLinkOpen(false);
  };

  const toolbarContent = (
    <div
      role="toolbar"
      aria-label="Text formatting toolbar"
      className="flex items-center gap-0.5 rounded-xl border border-slate-800 bg-slate-900 px-1.5 py-1 text-slate-100 shadow-xl"
    >
      <button
        type="button"
        title="Bold"
        aria-label="Bold"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => apply('bold')}
        className={cn(
          'flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-slate-700',
          formats.bold && 'bg-primary text-white hover:bg-primary/90',
        )}
      >
        <Bold className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Italic"
        aria-label="Italic"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => apply('italic')}
        className={cn(
          'flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-slate-700',
          formats.italic && 'bg-primary text-white hover:bg-primary/90',
        )}
      >
        <Italic className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Underline"
        aria-label="Underline"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => apply('underline')}
        className={cn(
          'flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-slate-700',
          formats.underline && 'bg-primary text-white hover:bg-primary/90',
        )}
      >
        <Underline className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Subscript"
        aria-label="Subscript"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => apply('subscript')}
        className={cn(
          'flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-slate-700',
          formats.subscript && 'bg-primary text-white hover:bg-primary/90',
        )}
      >
        <Subscript className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Superscript"
        aria-label="Superscript"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => apply('superscript')}
        className={cn(
          'flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-slate-700',
          formats.superscript && 'bg-primary text-white hover:bg-primary/90',
        )}
      >
        <Superscript className="h-3.5 w-3.5" />
      </button>

      <div className="mx-1 h-4 w-px bg-slate-700" />

      {formats.link ? (
        <button
          type="button"
          title="Remove link"
          aria-label="Remove link"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => apply('unlink')}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/20 text-blue-300 transition-colors hover:bg-slate-700"
        >
          <Unlink className="h-3.5 w-3.5" />
        </button>
      ) : (
        <Popover open={linkOpen} onOpenChange={setLinkOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              title="Add link"
              aria-label="Add link"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setLinkUrl(formats.linkHref || 'https://')}
              className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-slate-700"
            >
              <Link2 className="h-3.5 w-3.5" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-64 p-2.5">
            <form onSubmit={applyLink} className="flex gap-1.5">
              <Input
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://example.com"
                className="h-8 text-xs"
              />
              <Button type="submit" size="sm" className="h-8 px-2.5">
                Set
              </Button>
            </form>
          </PopoverContent>
        </Popover>
      )}

      <div className="mx-1 h-4 w-px bg-slate-700" />

      <button
        type="button"
        title="Done editing block"
        aria-label="Done editing"
        onClick={() => sendToIframe({ type: 'VHE_FINISH_EDITING' })}
        className="flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-emerald-300 transition-colors hover:bg-slate-700"
      >
        <Check className="h-3.5 w-3.5" />
        <span>Done</span>
      </button>
    </div>
  );

  if (isMobile) {
    return (
      <div className="fixed inset-x-2 bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px))] z-40 flex justify-center">
        <div className="max-w-[calc(100vw-1rem)] overflow-x-auto">
          {toolbarContent}
        </div>
      </div>
    );
  }

  if (!point.visible) return null;

  return (
    <div
      style={{ transform: `translate3d(${point.x}px, ${point.y}px, 0)` }}
      className="fixed left-0 top-0 z-40 will-change-transform"
    >
      {toolbarContent}
    </div>
  );
};
