import React, { useState } from 'react';
import { FilePlus2, FileUp } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useEditorStore } from '@/store/editorStore';
import { useDocument } from '@/hooks/useDocument';
import { useMediaPicker } from '@/components/media/MediaUploader';
import { cn } from '@/utils/cn';

export const ImportDialog: React.FC = () => {
  const open = useEditorStore((s) => s.isImportDialogOpen);
  const setOpen = useEditorStore((s) => s.setImportDialogOpen);
  const isLoading = useEditorStore((s) => s.isLoading);

  const { openHtmlPicker } = useMediaPicker();
  const { importHtmlFile, createBlankLesson } = useDocument();
  const [dragOver, setDragOver] = useState(false);

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await importHtmlFile(file);
      setOpen(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Open HTML Document</DialogTitle>
          <DialogDescription>
            Choose an existing <code>.html</code> or <code>.htm</code> notes file
            from your device or drop it below.
          </DialogDescription>
        </DialogHeader>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => void handleDrop(e)}
          className={cn(
            'flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors',
            dragOver
              ? 'border-primary bg-primary/5'
              : 'border-muted-foreground/25 bg-muted/30',
          )}
        >
          <FileUp className="mb-3 h-9 w-9 text-primary" />
          <p className="text-sm font-medium text-foreground">
            Drag and drop your HTML file here
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Or browse from local / cloud storage
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              onClick={() => {
                setOpen(false);
                openHtmlPicker();
              }}
              disabled={isLoading}
            >
              Browse Files
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setOpen(false);
                createBlankLesson();
              }}
              disabled={isLoading}
            >
              <FilePlus2 className="h-4 w-4 text-primary" />
              New Blank Lesson
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
