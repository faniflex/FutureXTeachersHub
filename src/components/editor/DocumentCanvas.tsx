import React, { useState } from 'react';
import { FileUp, FileText, Sparkles, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useEditorStore } from '@/store/editorStore';
import { useDocument } from '@/hooks/useDocument';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useMediaPicker } from '@/components/media/MediaUploader';
import { IframeWrapper } from './IframeWrapper';
import { cn } from '@/utils/cn';

interface DocumentCanvasProps {
  iframeRef: React.RefObject<HTMLIFrameElement>;
  onUndo: () => void;
  onRedo: () => void;
}

export const DocumentCanvas: React.FC<DocumentCanvasProps> = ({
  iframeRef,
  onUndo,
  onRedo,
}) => {
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const zoom = useEditorStore((s) => s.zoom);
  const fitToWidth = useEditorStore((s) => s.fitToWidth);
  const isLoading = useEditorStore((s) => s.isLoading);
  const sendToIframe = useEditorStore((s) => s.sendToIframe);

  const { openHtmlPicker } = useMediaPicker();
  const { importHtmlFile, loadSampleNote } = useDocument();
  const { isMobile } = useResponsiveLayout();
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const scale = fitToWidth ? 1 : zoom / 100;

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isDraggingOver) setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDraggingOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void importHtmlFile(file);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && parsedDoc) {
      sendToIframe({ type: 'VHE_FINISH_EDITING' });
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleBackdropClick}
      className={cn(
        'relative flex-1 overflow-auto bg-slate-200/75 transition-colors',
        isMobile ? 'p-0 pb-20' : 'p-4 md:p-6 lg:p-8',
      )}
    >
      {isDraggingOver && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-primary/10 backdrop-blur-[2px]">
          <div className="rounded-2xl border-2 border-dashed border-primary bg-card px-8 py-6 text-center shadow-2xl">
            <FileUp className="mx-auto mb-2 h-10 w-10 text-primary" />
            <p className="text-base font-semibold text-foreground">
              Drop your HTML notes file to open
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Supports .html and .htm educational documents
            </p>
          </div>
        </div>
      )}

      {!parsedDoc ? (
        <div className="flex h-full min-h-[420px] items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl border bg-card p-6 text-center shadow-xl sm:p-8">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <FileText className="h-7 w-7" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Visual HTML Notes Editor
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Open any existing educational HTML note to edit text, insert images or
              audio, and export a clean standalone file — while keeping your original
              CSS, layout, and MathJax equations intact.
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <Button
                size="lg"
                onClick={openHtmlPicker}
                disabled={isLoading}
                className="w-full sm:w-auto"
              >
                <FileUp className="h-4 w-4" />
                Open HTML File
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => void loadSampleNote()}
                disabled={isLoading}
                className="w-full sm:w-auto"
              >
                <Sparkles className="h-4 w-4 text-primary" />
                Try Sample MathJax Notes
              </Button>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t pt-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Runs 100% locally in your browser
              </span>
              <span>Drag & drop .html / .htm anywhere</span>
            </div>
          </div>
        </div>
      ) : (
        <div
          onClick={handleBackdropClick}
          className={cn(
            'mx-auto flex h-full justify-center',
            fitToWidth ? 'w-full max-w-5xl' : 'w-fit min-w-full',
          )}
        >
          <div
            style={{
              width: fitToWidth ? '100%' : `${Math.round(920 * scale)}px`,
              height: fitToWidth
                ? '100%'
                : `${Math.round((100 / scale) * 100)}%`,
            }}
            className={cn(
              'relative overflow-hidden bg-white transition-all',
              isMobile
                ? 'h-full w-full'
                : 'min-h-[calc(100vh-9rem)] rounded-xl border border-slate-300/80 shadow-lg',
            )}
          >
            <div
              style={
                fitToWidth
                  ? undefined
                  : {
                      width: '920px',
                      height: `${Math.round((100 / scale) * 100)}%`,
                      transform: `scale(${scale})`,
                      transformOrigin: 'top left',
                    }
              }
              className="h-full w-full"
            >
              <IframeWrapper
                iframeRef={iframeRef}
                onShortcutUndo={onUndo}
                onShortcutRedo={onRedo}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
