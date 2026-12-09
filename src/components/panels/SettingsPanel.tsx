import React from 'react';
import { PanelRightClose } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useEditorStore } from '@/store/editorStore';
import { MediaSettings } from './MediaSettings';

export const SettingsPanel: React.FC = () => {
  const isSidePanelOpen = useEditorStore((s) => s.isSidePanelOpen);
  const setSidePanelOpen = useEditorStore((s) => s.setSidePanelOpen);
  const isMobileDrawerOpen = useEditorStore((s) => s.isMobileDrawerOpen);
  const setMobileDrawerOpen = useEditorStore((s) => s.setMobileDrawerOpen);

  const { isMobile, isTablet } = useResponsiveLayout();

  if (isMobile || isTablet) {
    return (
      <Drawer open={isMobileDrawerOpen} onOpenChange={setMobileDrawerOpen}>
        <DrawerContent>
          <DrawerHeader className="border-b pb-3">
            <DrawerTitle>Media Inspector</DrawerTitle>
            <DrawerDescription>
              Customize selected images, audio, and equations.
            </DrawerDescription>
          </DrawerHeader>
          <div className="max-h-[70vh] overflow-y-auto">
            <MediaSettings />
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  if (!isSidePanelOpen) return null;

  return (
    <aside
      aria-label="Media inspector panel"
      className="flex h-full w-80 shrink-0 flex-col border-l bg-card"
    >
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Media
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          title="Collapse side panel"
          aria-label="Collapse side panel"
          onClick={() => setSidePanelOpen(false)}
        >
          <PanelRightClose className="h-4 w-4" />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <MediaSettings />
      </div>
    </aside>
  );
};
