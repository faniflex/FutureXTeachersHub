import React, { useEffect, useState } from 'react';
import { Download, FileCheck2, Loader2, Sigma } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useEditorStore } from '@/store/editorStore';
import {
  buildStandaloneHtmlDocument,
  triggerHtmlDownload,
} from '@/services/htmlExporter';
import { requestCleanBodyFromIframe } from '@/components/editor/IframeWrapper';
import { defaultEditedFilename } from '@/utils/domHelpers';

export const ExportDialog: React.FC = () => {
  const open = useEditorStore((s) => s.isExportDialogOpen);
  const setOpen = useEditorStore((s) => s.setExportDialogOpen);
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const rawSourceHtml = useEditorStore((s) => s.rawSourceHtml);
  const filename = useEditorStore((s) => s.filename);
  const stats = useEditorStore((s) => s.stats);
  const sendToIframe = useEditorStore((s) => s.sendToIframe);
  const setDirty = useEditorStore((s) => s.setDirty);

  const [outFilename, setOutFilename] = useState('notes-edited.html');
  const [embedOfflineMathJax, setEmbedOfflineMathJax] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (open) {
      setOutFilename(defaultEditedFilename(filename));
    }
  }, [open, filename]);

  const handleExport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsedDoc) return;

    setIsExporting(true);
    try {
      const cleanBodyHtml = await requestCleanBodyFromIframe(sendToIframe);
      const standaloneHtml = await buildStandaloneHtmlDocument(
        parsedDoc,
        cleanBodyHtml,
        {
          filename: outFilename,
          embedOfflineMathJax,
          rawSourceHtml,
        },
      );
      const savedName = triggerHtmlDownload(standaloneHtml, outFilename);
      setDirty(false);
      setOpen(false);
      toast.success(`Exported standalone document "${savedName}"`);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Export failed. Please try again.',
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileCheck2 className="h-5 w-5 text-primary" />
            Export Standalone HTML
          </DialogTitle>
          <DialogDescription>
            Generates a single self-contained HTML file with your original styles,
            MathJax equations, and embedded Base64 images and audio.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleExport} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="vhe-export-filename">Export filename</Label>
            <Input
              id="vhe-export-filename"
              value={outFilename}
              onChange={(e) => setOutFilename(e.target.value)}
              placeholder="lecture-notes-edited.html"
              required
            />
          </div>

          <div className="rounded-xl border bg-muted/40 p-3 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">What gets included:</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>Original CSS, layout structure, and document scripts</li>
              <li>
                {stats?.imageCount ?? 0} image(s) and {stats?.audioCount ?? 0} audio
                clip(s)
              </li>
              <li>All temporary editor buttons and highlights stripped cleanly</li>
            </ul>
          </div>

          {parsedDoc?.hasMathJax && (
            <div className="flex items-start justify-between gap-3 rounded-xl border p-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-sm font-medium">
                  <Sigma className="h-4 w-4 text-primary" />
                  Embed offline MathJax runtime
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Replaces external MathJax CDN links with an inline SVG MathJax
                  bundle (~1.6 MB, Apache-2.0) so equations render with no internet
                  connection.
                </p>
              </div>
              <Switch
                checked={embedOfflineMathJax}
                onCheckedChange={setEmbedOfflineMathJax}
                aria-label="Embed offline MathJax runtime"
              />
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isExporting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isExporting || !parsedDoc}>
              {isExporting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Exporting…
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  Download HTML
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
