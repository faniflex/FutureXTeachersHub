import { useCallback } from 'react';
import { toast } from 'sonner';
import { parseHtmlDocument } from '@/services/htmlParser';
import { useEditorStore } from '@/store/editorStore';
import { useHistoryStore } from '@/store/historyStore';
import { isHtmlFile, readHtmlFileAsText } from '@/utils/fileReader';

export function useDocument() {
  const setDocument = useEditorStore((s) => s.setDocument);
  const updateParsedBodyForReload = useEditorStore(
    (s) => s.updateParsedBodyForReload,
  );
  const setLoading = useEditorStore((s) => s.setLoading);
  const setRunScripts = useEditorStore((s) => s.setRunScripts);
  const clearHistory = useHistoryStore((s) => s.clearHistory);

  const importHtmlText = useCallback(
    (htmlText: string, filename: string, runScriptsOverride?: boolean) => {
      const state = useEditorStore.getState();
      const useScripts = runScriptsOverride ?? state.runScripts;
      const parsedDoc = parseHtmlDocument(htmlText, { runScripts: useScripts });
      clearHistory();
      setDocument({
        rawSourceHtml: htmlText,
        parsedDoc,
        filename,
      });
      toast.success(`Opened "${filename}"`);
    },
    [clearHistory, setDocument],
  );

  const importHtmlFile = useCallback(
    async (file: File) => {
      if (!isHtmlFile(file)) {
        toast.error('Please choose a valid .html or .htm file.');
        return;
      }
      setLoading(true);
      try {
        const htmlText = await readHtmlFileAsText(file);
        importHtmlText(htmlText, file.name);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'That file could not be opened as an HTML document.';
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    },
    [importHtmlText, setLoading],
  );

  const loadSampleNote = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await fetch('/sample-notes.html');
      if (!resp.ok) throw new Error('Sample notes file not found.');
      const text = await resp.text();
      importHtmlText(text, 'calculus-study-notes.html');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to load sample notes.',
      );
    } finally {
      setLoading(false);
    }
  }, [importHtmlText, setLoading]);

  const toggleDocumentScripts = useCallback(
    (enabled: boolean) => {
      const { rawSourceHtml, parsedDoc } = useEditorStore.getState();
      setRunScripts(enabled);
      if (!rawSourceHtml || !parsedDoc) return;

      const currentBody =
        useHistoryStore.getState().currentResolvedHtml() ?? parsedDoc.bodyHtml;
      const reparsed = parseHtmlDocument(rawSourceHtml, { runScripts: enabled });
      updateParsedBodyForReload(currentBody, reparsed);
      toast.info(
        enabled
          ? 'Document scripts enabled inside sandboxed preview.'
          : 'Non-MathJax document scripts paused for editing safety.',
      );
    },
    [setRunScripts, updateParsedBodyForReload],
  );

  return {
    importHtmlFile,
    importHtmlText,
    loadSampleNote,
    toggleDocumentScripts,
  };
}
