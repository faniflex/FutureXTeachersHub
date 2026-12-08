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

  const createBlankLesson = useCallback(() => {
    const blankHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Untitled Lesson Notes</title>
  <style>
    body {
      font-family: system-ui, -apple-system, sans-serif;
      line-height: 1.7;
      color: #0A2540;
      max-width: 780px;
      margin: 0 auto;
      padding: 36px 28px;
      background: #ffffff;
    }
    h1 { color: #0A2540; border-bottom: 2px solid #0066FF; padding-bottom: 10px; }
    h2 { color: #0066FF; margin-top: 24px; }
    blockquote { background: #eff6ff; border-left: 4px solid #0066FF; padding: 12px 16px; border-radius: 6px; margin: 16px 0; }
  </style>
</head>
<body>
  <h1>New Lesson Title</h1>
  <p>Click here to start writing your lesson notes, or click + to add headings, lists, quotes, images, or audio.</p>
</body>
</html>`;
    importHtmlText(blankHtml, 'untitled-lesson.html');
  }, [importHtmlText]);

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
    createBlankLesson,
    toggleDocumentScripts,
  };
}
