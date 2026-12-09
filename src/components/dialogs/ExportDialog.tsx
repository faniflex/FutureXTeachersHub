import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileCheck2,
  Loader2,
  Send,
} from 'lucide-react';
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

interface DeveloperContact {
  name: string;
  handle: string;
  url: string;
}

const NOTE_DEVELOPERS: DeveloperContact[] = [
  {
    name: 'Fanuel',
    handle: '@fanuel_exe',
    url: 'https://t.me/fanuel_exe',
  },
  {
    name: 'Woldemariam',
    handle: '@sonempireg',
    url: 'https://t.me/sonempireg',
  },
];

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
  const [exportedFilename, setExportedFilename] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setOutFilename(defaultEditedFilename(filename));
      setExportedFilename(null);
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
      setExportedFilename(savedName);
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
            {exportedFilename ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-[#0066FF]" />
                Export Complete
              </>
            ) : (
              <>
                <FileCheck2 className="h-5 w-5 text-[#0066FF]" />
                Export HTML
              </>
            )}
          </DialogTitle>
        </DialogHeader>

        {exportedFilename ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#0066FF]/20 bg-[#0066FF]/5 px-3.5 py-2.5 text-xs text-foreground">
              <span className="font-semibold text-[#0066FF] dark:text-[#38BDF8]">
                {exportedFilename}
              </span>{' '}
              has been downloaded with high-resolution media and MathJax equations preserved.
            </div>

            <section
              aria-label="Share this document with the Note Developers"
              className="space-y-3 rounded-2xl border border-[#0066FF]/25 bg-gradient-to-br from-[#0066FF]/10 via-card to-[#38BDF8]/10 p-4 shadow-sm"
            >
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0066FF] text-white shadow-sm">
                  <Send className="h-3.5 w-3.5" />
                </div>
                <h3 className="text-sm font-bold text-foreground">
                  Share this document with the Note Developers
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {NOTE_DEVELOPERS.map((dev) => (
                  <a
                    key={dev.handle}
                    href={dev.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between gap-2 rounded-xl border border-[#0066FF]/25 bg-white px-3 py-2.5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#0066FF] hover:shadow-md dark:bg-[#0A2540]"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-foreground">
                        {dev.name}
                      </div>
                      <div className="truncate text-[11px] font-medium text-[#0066FF] dark:text-[#38BDF8]">
                        {dev.handle}
                      </div>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#0066FF] transition-transform group-hover:translate-x-0.5 dark:text-[#38BDF8]" />
                  </a>
                ))}
              </div>
            </section>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setExportedFilename(null)}
              >
                Export Another
              </Button>
              <Button type="button" onClick={() => setOpen(false)}>
                Done
              </Button>
            </DialogFooter>
          </div>
        ) : (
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
        )}
      </DialogContent>
    </Dialog>
  );
};
