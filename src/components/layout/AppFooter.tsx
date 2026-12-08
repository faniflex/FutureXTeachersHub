import React from 'react';
import { toast } from 'sonner';

export const AppFooter: React.FC = () => {
  const showInfo = (topic: string, message: string) => {
    toast.info(`${topic}: ${message}`);
  };

  return (
    <footer className="hidden shrink-0 items-center justify-between border-t bg-card/80 px-5 py-2 text-[11px] text-muted-foreground backdrop-blur-md md:flex">
      <div className="flex items-center gap-2">
        <span className="font-semibold text-foreground">
          FutureX Teachers Hub
        </span>
        <span className="text-muted-foreground/60">·</span>
        <span>Empowering Educators. Shaping the Future.</span>
        <span className="text-muted-foreground/60">·</span>
        <span className="font-medium text-[#0066FF] dark:text-[#38BDF8]">
          Developed by Fåni
        </span>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() =>
            showInfo(
              'Support',
              'Need help authoring HTML lessons? Open an .html file or create a blank lesson in Note Editor.',
            )
          }
          className="transition-colors hover:text-foreground"
        >
          Support
        </button>
        <span aria-hidden="true">•</span>
        <button
          type="button"
          onClick={() =>
            showInfo(
              'Documentation',
              'Supports inline editing, MathJax protection, Base64 media embedding, and standalone HTML export.',
            )
          }
          className="transition-colors hover:text-foreground"
        >
          Documentation
        </button>
        <span aria-hidden="true">•</span>
        <button
          type="button"
          onClick={() =>
            showInfo(
              'Privacy',
              '100% browser-local workspace. Your lesson notes and media never leave your device.',
            )
          }
          className="transition-colors hover:text-foreground"
        >
          Privacy
        </button>
        <span aria-hidden="true">•</span>
        <button
          type="button"
          onClick={() =>
            showInfo(
              'Contact',
              'FutureX Teachers Hub · Developed by Fåni for educators worldwide.',
            )
          }
          className="transition-colors hover:text-foreground"
        >
          Contact
        </button>
      </div>
    </footer>
  );
};
