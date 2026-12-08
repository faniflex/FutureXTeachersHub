import React, { useEffect, useState } from 'react';
import { Download, FileCheck2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  const sendToIframe = useEditorStore((s) => s.sendToIframe);
  const setDirty = useEditorStore((s) => s.setDirty);

  const [outFilename, setOutFilename] = useState('notes-edited.html');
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
          embedOfflineMathJax: false,
          rawSourceHtml,
        },
      );
      const savedName = triggerHtmlDownload(standaloneHtml, outFilename);
      setDirty(false);
      setOpen(false);
      toast.success(`Exported "${savedName}"`);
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
            Export HTML
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleExport} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="vhe-export-filename">Filename</Label>
            <Input
              id="vhe-export-filename"
              value={outFilename}
              onChange={(e) => setOutFilename(e.target.value)}
              placeholder="lecture-notes-edited.html"
              required
            />
          </div>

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
