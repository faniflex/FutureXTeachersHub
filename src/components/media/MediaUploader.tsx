import React, { createContext, useCallback, useContext, useRef } from 'react';
import { toast } from 'sonner';
import { processMediaFile } from '@/services/mediaProcessor';
import { useEditorStore } from '@/store/editorStore';
import { useDocument } from '@/hooks/useDocument';
import type { MediaKind } from '@/types/editor';

export interface MediaPickRequest {
  kind: MediaKind;
  targetBlockId?: string | null;
  replaceMediaId?: string | null;
}

interface MediaPickerContextValue {
  openHtmlPicker: () => void;
  openMediaPicker: (request: MediaPickRequest) => void;
}

const MediaPickerContext = createContext<MediaPickerContextValue | null>(null);

export function useMediaPicker(): MediaPickerContextValue {
  const ctx = useContext(MediaPickerContext);
  if (!ctx) {
    throw new Error('useMediaPicker must be used inside MediaUploaderProvider');
  }
  return ctx;
}

export const MediaUploaderProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const htmlInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const pendingRequestRef = useRef<MediaPickRequest | null>(null);

  const { importHtmlFile } = useDocument();
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const sendToIframe = useEditorStore((s) => s.sendToIframe);
  const setLoading = useEditorStore((s) => s.setLoading);
  const setInsertAnchorBlockId = useEditorStore((s) => s.setInsertAnchorBlockId);

  const openHtmlPicker = useCallback(() => {
    htmlInputRef.current?.click();
  }, []);

  const openMediaPicker = useCallback(
    (request: MediaPickRequest) => {
      if (!parsedDoc) {
        toast.error('Please open an HTML document first.');
        return;
      }
      const preservedAnchor =
        request.targetBlockId !== undefined
          ? request.targetBlockId
          : useEditorStore.getState().insertAnchorBlockId;
      pendingRequestRef.current = {
        ...request,
        targetBlockId: preservedAnchor ?? null,
      };
      if (request.kind === 'image') {
        imageInputRef.current?.click();
      } else {
        audioInputRef.current?.click();
      }
    },
    [parsedDoc],
  );

  const handleHtmlChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;
    try {
      await importHtmlFile(file);
    } finally {
      // Reset ONLY after file reading completes so mobile cloud URIs remain valid
      inputEl.value = '';
    }
  };

  const handleMediaChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: MediaKind,
  ) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    const req = pendingRequestRef.current;
    pendingRequestRef.current = null;

    if (!file) {
      setInsertAnchorBlockId(null);
      inputEl.value = '';
      return;
    }

    setLoading(true);
    try {
      const processed = await processMediaFile(file, kind);
      if (processed.warning) {
        toast.warning(processed.warning);
      }

      if (req?.replaceMediaId) {
        sendToIframe({
          type: 'VHE_REPLACE_MEDIA',
          mediaId: req.replaceMediaId,
          mediaKind: kind,
          dataUrl: processed.dataUrl,
          filename: processed.filename,
        });
        toast.success(
          kind === 'image' ? 'Image replaced.' : 'Audio file replaced.',
        );
      } else {
        sendToIframe({
          type: 'VHE_INSERT_MEDIA',
          targetBlockId: req?.targetBlockId ?? null,
          mediaKind: kind,
          dataUrl: processed.dataUrl,
          filename: processed.filename,
        });
        toast.success(
          kind === 'image' ? 'Image inserted.' : 'Audio inserted.',
        );
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : `Could not read the selected ${kind} file.`,
      );
    } finally {
      setInsertAnchorBlockId(null);
      setLoading(false);
      // Critical mobile fix: only reset input value after ArrayBuffer/FileReader finishes
      inputEl.value = '';
    }
  };

  return (
    <MediaPickerContext.Provider value={{ openHtmlPicker, openMediaPicker }}>
      {children}
      <input
        ref={htmlInputRef}
        type="file"
        accept=".html,.htm,.xhtml,text/html"
        hidden
        onChange={handleHtmlChange}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*,.png,.jpg,.jpeg,.gif,.svg,.webp,.bmp,.avif"
        hidden
        onChange={(e) => handleMediaChange(e, 'image')}
      />
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.ogg,.oga,.aac,.m4a,.flac,.opus,.weba"
        hidden
        onChange={(e) => handleMediaChange(e, 'audio')}
      />
    </MediaPickerContext.Provider>
  );
};
