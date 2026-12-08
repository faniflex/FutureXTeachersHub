import React, { useEffect, useState } from 'react';
import { PanelRightClose } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useEditorStore } from '@/store/editorStore';
import { DocumentPanel } from './DocumentPanel';
import { MediaSettings } from './MediaSettings';

const PanelTabs: React.FC = () => {
  const selectedElement = useEditorStore((s) => s.selectedElement);
  const [tab, setTab] = useState<'document' | 'element'>('document');

  useEffect(() => {
    if (selectedElement?.kind === 'image' || selectedElement?.kind === 'audio') {
      setTab('element');
    }
  }, [selectedElement]);

  return (
    <Tabs
      value={tab}
      onValueChange={(v) => setTab(v as 'document' | 'element')}
      className="flex h-full flex-col"
    >
      <div className="px-4 pt-3">
        <TabsList className="grid w-full grid-cols-2 rounded-xl">
          <TabsTrigger value="element" className="rounded-lg">Media</TabsTrigger>
          <TabsTrigger value="document" className="rounded-lg">Analytics</TabsTrigger>
        </TabsList>
      </div>
      <div className="flex-1 overflow-y-auto">
        <TabsContent value="element" className="mt-0">
          <MediaSettings />
        </TabsContent>
        <TabsContent value="document" className="mt-0">
          <DocumentPanel />
        </TabsContent>
      </div>
    </Tabs>
  );
};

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
            <DrawerTitle>Document & Media Settings</DrawerTitle>
            <DrawerDescription>
              Inspect document structure or customize selected media.
            </DrawerDescription>
          </DrawerHeader>
          <div className="max-h-[70vh] overflow-y-auto">
            <PanelTabs />
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  if (!isSidePanelOpen) return null;

  return (
    <aside
      aria-label="Document and media settings panel"
      className="flex h-full w-80 shrink-0 flex-col border-l bg-card"
    >
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Inspector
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
      <div className="min-h-0 flex-1 overflow-hidden">
        <PanelTabs />
      </div>
    </aside>
  );
};
