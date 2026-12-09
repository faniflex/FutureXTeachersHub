import React, { useState } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useIframeRectToViewport } from '@/hooks/useFloatingControls';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useEditorStore } from '@/store/editorStore';
import { useMediaPicker } from './MediaUploader';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';

interface AudioToolbarProps {
  iframeRef: React.RefObject<HTMLIFrameElement>;
}

export const AudioToolbar: React.FC<AudioToolbarProps> = ({ iframeRef }) => {
  const mode = useEditorStore((s) => s.mode);
  const selectedElement = useEditorStore((s) => s.selectedElement);
  const zoom = useEditorStore((s) => s.zoom);
  const fitToWidth = useEditorStore((s) => s.fitToWidth);
  const sendToIframe = useEditorStore((s) => s.sendToIframe);

  const { openMediaPicker } = useMediaPicker();
  const { isMobile } = useResponsiveLayout();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const isAudio = mode === 'edit' && selectedElement?.kind === 'audio';
  const effectiveZoom = fitToWidth ? 100 : zoom;

  const point = useIframeRectToViewport(
    iframeRef,
    isAudio ? selectedElement.rect : null,
    effectiveZoom,
    { toolbarWidth: 210, toolbarHeight: 42, offset: 12 },
  );

  if (!isAudio || selectedElement.kind !== 'audio') return null;

  const handleDelete = () => {
    sendToIframe({
      type: 'VHE_DELETE_MEDIA',
      mediaId: selectedElement.mediaId,
    });
    toast.success('Audio player removed.');
  };

  const toolbarContent = (
    <div
      role="toolbar"
      aria-label="Audio controls"
      className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 p-1 text-slate-100 shadow-2xl"
    >
      <button
        type="button"
        title="Replace audio file"
        aria-label="Replace audio file"
        onClick={() =>
          openMediaPicker({
            kind: 'audio',
            replaceMediaId: selectedElement.mediaId,
          })
        }
        className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors hover:bg-slate-700"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        <span>Replace Audio</span>
      </button>
      <div className="h-4 w-px bg-slate-700" />
      <button
        type="button"
        title="Delete audio"
        aria-label="Delete audio"
        onClick={() => setConfirmDeleteOpen(true)}
        className="flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-950 hover:text-rose-200"
      >
        <Trash2 className="h-3.5 w-3.5" />
        <span>Delete</span>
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

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Delete this audio player?"
        description="This removes the embedded audio recording from your document."
        confirmLabel="Delete Audio"
        onConfirm={handleDelete}
      />
    </>
  );
};
