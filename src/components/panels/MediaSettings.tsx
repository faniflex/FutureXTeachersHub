import React, { useEffect, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ImagePlus,
  Music2,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { useEditorStore } from '@/store/editorStore';
import { useMediaPicker } from '@/components/media/MediaUploader';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import type { ImageAlignment } from '@/types/editor';

export const MediaSettings: React.FC = () => {
  const selectedElement = useEditorStore((s) => s.selectedElement);
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const sendToIframe = useEditorStore((s) => s.sendToIframe);
  const { openMediaPicker } = useMediaPicker();

  const [altText, setAltText] = useState('');
  const [captionText, setCaptionText] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (selectedElement?.kind === 'image') {
      setAltText(selectedElement.alt);
      setCaptionText(selectedElement.caption);
    }
  }, [selectedElement]);

  if (!parsedDoc) {
    return (
      <div className="p-4 text-xs text-muted-foreground">
        Open a document to select or insert images and audio.
      </div>
    );
  }

  if (!selectedElement) {
    return (
      <div className="space-y-4 p-4">
        <div className="rounded-xl border border-dashed bg-muted/25 p-4 text-center">
          <p className="text-xs font-medium text-foreground">
            No element selected
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Click any paragraph, image, or audio player in the document to inspect
            or customize it here.
          </p>
        </div>

        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Quick Insert
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => openMediaPicker({ kind: 'image' })}
            >
              <ImagePlus className="h-3.5 w-3.5 text-primary" />
              Add Image
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => openMediaPicker({ kind: 'audio' })}
            >
              <Music2 className="h-3.5 w-3.5 text-primary" />
              Add Audio
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (selectedElement.kind === 'text') {
    return (
      <div className="space-y-4 p-4">
        <div className="rounded-xl border bg-muted/30 p-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Selected Block
          </div>
          <p className="mt-1 text-sm font-semibold text-foreground">
            &lt;{selectedElement.tagName.toLowerCase()}&gt; Text Block
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Type directly in the canvas. Highlight text to apply bold, italic,
            underline, subscript, superscript, or links.
          </p>
        </div>

        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Insert After This Block
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                openMediaPicker({
                  kind: 'image',
                  targetBlockId: selectedElement.blockId,
                })
              }
            >
              <ImagePlus className="h-3.5 w-3.5 text-primary" />
              Image
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                openMediaPicker({
                  kind: 'audio',
                  targetBlockId: selectedElement.blockId,
                })
              }
            >
              <Music2 className="h-3.5 w-3.5 text-primary" />
              Audio
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (selectedElement.kind === 'audio') {
    return (
      <div className="space-y-4 p-4">
        <div className="rounded-xl border bg-muted/30 p-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Selected Audio
          </div>
          <p className="mt-1 truncate text-sm font-semibold text-foreground">
            {selectedElement.title || 'Embedded Audio Player'}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Button
            variant="outline"
            onClick={() =>
              openMediaPicker({
                kind: 'audio',
                replaceMediaId: selectedElement.mediaId,
              })
            }
          >
            <RefreshCw className="h-4 w-4" />
            Replace Audio File
          </Button>
          <Button
            variant="destructive"
            onClick={() => setConfirmDeleteOpen(true)}
          >
            <Trash2 className="h-4 w-4" />
            Delete Audio
          </Button>
        </div>

        <ConfirmDialog
          open={confirmDeleteOpen}
          onOpenChange={setConfirmDeleteOpen}
          title="Delete this audio player?"
          description="This removes the audio clip from your document."
          confirmLabel="Delete Audio"
          onConfirm={() => {
            sendToIframe({
              type: 'VHE_DELETE_MEDIA',
              mediaId: selectedElement.mediaId,
            });
            toast.success('Audio player removed.');
          }}
        />
      </div>
    );
  }

  if (selectedElement.kind === 'math') {
    return (
      <div className="space-y-4 p-4">
        <div className="rounded-xl border bg-muted/30 p-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Selected Equation ({selectedElement.displayMode})
          </div>
          <pre className="mt-2 overflow-x-auto rounded-lg bg-[#081426] p-2.5 font-mono text-xs text-[#38BDF8]">
            {selectedElement.latex}
          </pre>
        </div>

        <Button
          size="sm"
          className="w-full"
          onClick={() =>
            useEditorStore.getState().openMathEditorForNode({
              mathId: selectedElement.mathId,
              latex: selectedElement.latex,
              displayMode: selectedElement.displayMode,
            })
          }
        >
          Edit LaTeX Equation
        </Button>
      </div>
    );
  }

  if (selectedElement.kind !== 'image') {
    return null;
  }

  // Image selected
  const presets = [25, 50, 75, 100];
  const currentPercent = selectedElement.widthPercent ?? 100;

  const updatePatch = (patch: {
    widthPercent?: number;
    align?: ImageAlignment;
    caption?: string;
    alt?: string;
  }) => {
    sendToIframe({
      type: 'VHE_UPDATE_IMAGE',
      mediaId: selectedElement.mediaId,
      patch,
    });
  };

  return (
    <div className="space-y-4 p-4">
      <div className="rounded-xl border bg-muted/30 p-3">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Image Settings
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Displayed: {selectedElement.widthPx}px wide (Original:{' '}
          {selectedElement.naturalWidth} × {selectedElement.naturalHeight})
        </p>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <Label>Width ({currentPercent}%)</Label>
        </div>
        <Slider
          value={[currentPercent]}
          min={15}
          max={100}
          step={5}
          onValueChange={([val]) => updatePatch({ widthPercent: val })}
        />
        <div className="grid grid-cols-4 gap-1.5">
          {presets.map((pct) => (
            <Button
              key={pct}
              type="button"
              size="sm"
              variant={currentPercent === pct ? 'default' : 'outline'}
              onClick={() => updatePatch({ widthPercent: pct })}
            >
              {pct}%
            </Button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Alignment</Label>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              ['left', 'Left', AlignLeft],
              ['center', 'Center', AlignCenter],
              ['right', 'Right', AlignRight],
            ] as const
          ).map(([val, label, Icon]) => (
            <Button
              key={val}
              type="button"
              size="sm"
              variant={selectedElement.align === val ? 'default' : 'outline'}
              onClick={() => updatePatch({ align: val })}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </Button>
          ))}
        </div>
      </div>

      <Separator />

      <div className="space-y-2">
        <Label htmlFor="vhe-panel-caption">Caption</Label>
        <div className="flex gap-1.5">
          <Input
            id="vhe-panel-caption"
            value={captionText}
            onChange={(e) => setCaptionText(e.target.value)}
            placeholder="Optional figure caption"
            className="h-8 text-xs"
          />
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => {
              updatePatch({ caption: captionText });
              toast.success('Caption saved.');
            }}
          >
            Apply
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="vhe-panel-alt">Alt description</Label>
        <div className="flex gap-1.5">
          <Input
            id="vhe-panel-alt"
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Accessibility description"
            className="h-8 text-xs"
          />
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => {
              updatePatch({ alt: altText });
              toast.success('Alt text updated.');
            }}
          >
            Save
          </Button>
        </div>
      </div>

      <Separator />

      <div className="flex flex-col gap-2">
        <Button
          variant="outline"
          onClick={() =>
            openMediaPicker({
              kind: 'image',
              replaceMediaId: selectedElement.mediaId,
            })
          }
        >
          <RefreshCw className="h-4 w-4" />
          Replace Image
        </Button>
        <Button
          variant="destructive"
          onClick={() => setConfirmDeleteOpen(true)}
        >
          <Trash2 className="h-4 w-4" />
          Delete Image
        </Button>
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Delete this image?"
        description="This removes the image and its caption from the document."
        confirmLabel="Delete Image"
        onConfirm={() => {
          sendToIframe({
            type: 'VHE_DELETE_MEDIA',
            mediaId: selectedElement.mediaId,
          });
          toast.success('Image deleted.');
        }}
      />
    </div>
  );
};
