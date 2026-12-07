import React, { useEffect, useState } from 'react';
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

interface ImageCaptionEditorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialCaption: string;
  onSave: (caption: string) => void;
}

export const ImageCaptionEditor: React.FC<ImageCaptionEditorProps> = ({
  open,
  onOpenChange,
  initialCaption,
  onSave,
}) => {
  const [caption, setCaption] = useState(initialCaption);

  useEffect(() => {
    if (open) setCaption(initialCaption);
  }, [open, initialCaption]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(caption.trim());
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Image Caption</DialogTitle>
          <DialogDescription>
            Add a descriptive caption below the image, or leave blank to remove it.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="vhe-caption-input">Caption text</Label>
            <Input
              id="vhe-caption-input"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Figure 1: Velocity-time graph..."
              autoFocus
            />
          </div>
          <DialogFooter>
            {initialCaption && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onSave('');
                  onOpenChange(false);
                }}
              >
                Remove Caption
              </Button>
            )}
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Caption</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
