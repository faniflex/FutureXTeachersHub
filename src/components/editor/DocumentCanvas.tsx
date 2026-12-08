import React, { useState } from 'react';
import { FilePlus2, FileUp, ShieldCheck } from 'lucide-react';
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
  const { importHtmlFile, createBlankLesson } = useDocument();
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
        'relative flex-1 overflow-auto bg-slate-100/90 transition-colors dark:bg-[#081426]',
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
        <div className="flex h-full min-h-[440px] items-center justify-center p-4 animate-fx-fade-up">
          <div className="fx-card w-full max-w-xl p-7 text-center sm:p-10">
            {/* Educational STEM Illustration */}
            <div className="mx-auto mb-5 flex h-24 w-44 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0066FF]/10 via-[#38BDF8]/10 to-[#0A2540]/5 ring-1 ring-[#0066FF]/20">
              <svg
                viewBox="0 0 180 96"
                aria-hidden="true"
                className="h-20 w-40"
                fill="none"
              >
                <rect
                  x="16"
                  y="14"
                  width="112"
                  height="68"
                  rx="12"
                  className="fill-card stroke-[#0066FF]/40"
                  strokeWidth="2"
                />
                <rect
                  x="28"
                  y="26"
                  width="54"
                  height="8"
                  rx="4"
                  fill="#0066FF"
                />
                <rect
                  x="28"
                  y="42"
                  width="86"
                  height="6"
                  rx="3"
                  className="fill-slate-300 dark:fill-slate-600"
                />
                <rect
                  x="28"
                  y="54"
                  width="68"
                  height="6"
                  rx="3"
                  className="fill-slate-300 dark:fill-slate-600"
                />
                <rect
                  x="28"
                  y="66"
                  width="42"
                  height="6"
                  rx="3"
                  fill="#38BDF8"
                />
                <circle
                  cx="138"
                  cy="58"
                  r="24"
                  fill="url(#fxGrad)"
                />
                <text
                  x="138"
                  y="65"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="22"
                  fontWeight="700"
                  fontFamily="Georgia, serif"
                >
                  ∑
                </text>
                <defs>
                  <linearGradient
                    id="fxGrad"
                    x1="114"
                    y1="34"
                    x2="162"
                    y2="82"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="#0066FF" />
                    <stop offset="1" stopColor="#38BDF8" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0066FF]/10 px-3 py-1 text-[11px] font-semibold text-[#0066FF] dark:bg-[#13243B] dark:text-[#38BDF8]">
              FutureX Note Editor · HTML &amp; MathJax Ready
            </div>

            <h2 className="mt-3 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Start Creating Your Next Great Lesson
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Open any educational HTML note to edit text inline, insert
              headings, lists, images, or voice audio, and export a clean
              standalone classroom file with CSS and MathJax equations intact.
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Button
                size="lg"
                onClick={openHtmlPicker}
                disabled={isLoading}
                className="w-full sm:w-auto"
              >
                <FileUp className="h-4 w-4" />
                Open HTML Lesson
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={createBlankLesson}
                disabled={isLoading}
                className="w-full sm:w-auto"
              >
                <FilePlus2 className="h-4 w-4 text-[#0066FF] dark:text-[#38BDF8]" />
                Create Blank Lesson
              </Button>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t pt-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                100% browser-local workspace
              </span>
              <span>Drag &amp; drop .html / .htm anywhere</span>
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
