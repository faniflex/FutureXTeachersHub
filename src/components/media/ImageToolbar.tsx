import React, { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  MessageSquarePlus,
  RefreshCw,
  Trash2,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { toast } from 'sonner';
import { useIframeRectToViewport } from '@/hooks/useFloatingControls';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useEditorStore } from '@/store/editorStore';
import { useMediaPicker } from './MediaUploader';
import { ImageCaptionEditor } from './ImageCaptionEditor';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { cn } from '@/utils/cn';
import { clamp as clampNum } from '@/utils/domHelpers';
import type { ImageAlignment } from '@/types/editor';

interface ImageToolbarProps {
  iframeRef: React.RefObject<HTMLIFrameElement>;
}

export const ImageToolbar: React.FC<ImageToolbarProps> = ({ iframeRef }) => {
  const mode = useEditorStore((s) => s.mode);
  const selectedElement = useEditorStore((s) => s.selectedElement);
  const zoom = useEditorStore((s) => s.zoom);
  const fitToWidth = useEditorStore((s) => s.fitToWidth);
  const sendToIframe = useEditorStore((s) => s.sendToIframe);

  const { openMediaPicker } = useMediaPicker();
  const { isMobile } = useResponsiveLayout();
  const [captionOpen, setCaptionOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const isImage = mode === 'edit' && selectedElement?.kind === 'image';
  const effectiveZoom = fitToWidth ? 100 : zoom;

  const point = useIframeRectToViewport(
    iframeRef,
    isImage ? selectedElement.rect : null,
    effectiveZoom,
    { toolbarWidth: 380, toolbarHeight: 44, offset: 12 },
  );

  if (!isImage || selectedElement.kind !== 'image') return null;

  const resizeBy = (deltaFraction: number) => {
    const nextWidth = clampNum(
      Math.round(selectedElement.widthPx * (1 + deltaFraction)),
      48,
      1800,
    );
    sendToIframe({
      type: 'VHE_UPDATE_IMAGE',
      mediaId: selectedElement.mediaId,
      patch: { widthPx: nextWidth },
    });
  };

  const setAlign = (align: ImageAlignment) => {
    sendToIframe({
      type: 'VHE_UPDATE_IMAGE',
      mediaId: selectedElement.mediaId,
      patch: { align },
    });
  };

  const handleSaveCaption = (caption: string) => {
    sendToIframe({
      type: 'VHE_UPDATE_IMAGE',
      mediaId: selectedElement.mediaId,
      patch: { caption },
    });
    toast.success(caption ? 'Caption updated.' : 'Caption removed.');
  };

  const handleDelete = () => {
    sendToIframe({
      type: 'VHE_DELETE_MEDIA',
      mediaId: selectedElement.mediaId,
    });
    toast.success('Image deleted.');
  };

  const toolbarContent = (
    <div
      role="toolbar"
      aria-label="Image controls"
      className="flex flex-wrap items-center gap-0.5 rounded-xl border border-slate-800 bg-slate-900 p-1 text-slate-100 shadow-2xl"
    >
      <button
        type="button"
        title="Replace image"
        aria-label="Replace image"
        onClick={() =>
          openMediaPicker({
            kind: 'image',
            replaceMediaId: selectedElement.mediaId,
          })
        }
        className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors hover:bg-slate-700"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Replace</span>
      </button>

      <div className="mx-0.5 h-4 w-px bg-slate-700" />

      <button
        type="button"
        title="Decrease image size"
        aria-label="Decrease image size"
        onClick={() => resizeBy(-0.15)}
        className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-slate-700"
      >
        <ZoomOut className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Increase image size"
        aria-label="Increase image size"
        onClick={() => resizeBy(0.15)}
        className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-slate-700"
      >
        <ZoomIn className="h-3.5 w-3.5" />
      </button>

      <div className="mx-0.5 h-4 w-px bg-slate-700" />

      <button
        type="button"
        title="Align left"
        aria-label="Align left"
        onClick={() => setAlign('left')}
        className={cn(
          'flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-slate-700',
          selectedElement.align === 'left' && 'bg-primary text-white',
        )}
      >
        <AlignLeft className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Align center"
        aria-label="Align center"
        onClick={() => setAlign('center')}
        className={cn(
          'flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-slate-700',
          selectedElement.align === 'center' && 'bg-primary text-white',
        )}
      >
        <AlignCenter className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Align right"
        aria-label="Align right"
        onClick={() => setAlign('right')}
        className={cn(
          'flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-slate-700',
          selectedElement.align === 'right' && 'bg-primary text-white',
        )}
      >
        <AlignRight className="h-3.5 w-3.5" />
      </button>

      <div className="mx-0.5 h-4 w-px bg-slate-700" />

      <button
        type="button"
        title={selectedElement.caption ? 'Edit caption' : 'Add caption'}
        aria-label={selectedElement.caption ? 'Edit caption' : 'Add caption'}
        onClick={() => setCaptionOpen(true)}
        className="flex h-8 items-center gap-1 rounded-lg px-2 text-xs transition-colors hover:bg-slate-700"
      >
        <MessageSquarePlus className="h-3.5 w-3.5" />
        <span className="hidden md:inline">Caption</span>
      </button>

      {selectedElement.caption && (
        <button
          type="button"
          title="Remove caption"
          aria-label="Remove caption"
          onClick={() => handleSaveCaption('')}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-slate-700 hover:text-white"
        >
          <XCircle className="h-3.5 w-3.5" />
        </button>
      )}

      <div className="mx-0.5 h-4 w-px bg-slate-700" />

      <button
        type="button"
        title="Delete image"
        aria-label="Delete image"
        onClick={() => setConfirmDeleteOpen(true)}
        className="flex h-8 items-center gap-1 rounded-lg px-2 text-xs text-rose-300 transition-colors hover:bg-rose-950 hover:text-rose-200"
      >
        <Trash2 className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Delete</span>
      </button>
    </div>
  );

  return (
    <>
      {isMobile ? (
        <div className="fixed inset-x-2 bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px))] z-40 flex justify-center">
          <div className="max-w-[calc(100vw-1rem)] overflow-x-auto">
            {toolbarContent}
          </div>
        </div>
      ) : (
        point.visible && (
          <div
            style={{ transform: `translate3d(${point.x}px, ${point.y}px, 0)` }}
            className="fixed left-0 top-0 z-40 will-change-transform"
          >
            {toolbarContent}
          </div>
        )
      )}

      <ImageCaptionEditor
        open={captionOpen}
        onOpenChange={setCaptionOpen}
        initialCaption={selectedElement.caption}
        onSave={handleSaveCaption}
      />

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Delete this image?"
        description="This removes the image and its caption from the document. You can still undo this action later."
        confirmLabel="Delete Image"
        onConfirm={handleDelete}
      />
    </>
  );
};
