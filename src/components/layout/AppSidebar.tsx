import React from 'react';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  FileEdit,
  FolderKanban,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { useEditorStore } from '@/store/editorStore';
import type { WorkspaceSection } from '@/types/editor';
import { cn } from '@/utils/cn';

interface NavItem {
  id: WorkspaceSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'editor', label: 'Note Editor', icon: FileEdit },
  { id: 'library', label: 'Resource Library', icon: FolderKanban },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const AppSidebar: React.FC = () => {
  const activeSection = useEditorStore((s) => s.activeSection);
  const setActiveSection = useEditorStore((s) => s.setActiveSection);
  const isSidebarCollapsed = useEditorStore((s) => s.isSidebarCollapsed);
  const setSidebarCollapsed = useEditorStore((s) => s.setSidebarCollapsed);
  const isMobileNavOpen = useEditorStore((s) => s.isMobileNavOpen);
  const setMobileNavOpen = useEditorStore((s) => s.setMobileNavOpen);
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const isDirty = useEditorStore((s) => s.isDirty);

  const renderNavContent = (collapsed: boolean, mobile = false) => (
    <div className="safe-top safe-bottom flex h-full flex-col bg-gradient-to-b from-[#0A2540] via-[#091D34] to-[#081426] text-slate-100">
      {/* Brand section inside sidebar */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-white/10 px-3',
          collapsed ? 'justify-center' : 'justify-between',
        )}
      >
        <button
          type="button"
          onClick={() => setActiveSection('dashboard')}
          className="flex items-center gap-2.5 text-left focus:outline-none"
        >
          <BrandLogo size="sm" />
          {!collapsed && (
            <div className="min-w-0">
              <div className="truncate text-sm font-bold tracking-tight text-white">
                FutureX
              </div>
              <div className="truncate text-[10px] font-medium uppercase tracking-wider text-[#38BDF8]">
                Teachers Hub
              </div>
            </div>
          )}
        </button>

        {mobile ? (
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileNavOpen(false)}
            className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          !collapsed && (
            <button
              type="button"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              onClick={() => setSidebarCollapsed(true)}
              className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {/* Navigation items */}
      <nav
        aria-label="Workspace navigation"
        className="flex-1 space-y-1.5 overflow-y-auto px-2.5 py-3"
      >
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeSection === id;
          const showLiveDot = id === 'editor' && Boolean(parsedDoc);
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveSection(id)}
              title={collapsed ? label : undefined}
              className={cn(
                'group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                collapsed && 'justify-center px-2',
                isActive
                  ? 'bg-gradient-to-r from-[#0066FF] to-[#2D7FF9] text-white shadow-[0_8px_22px_-6px_rgba(0,102,255,0.65)]'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white',
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110',
                  isActive ? 'text-white' : 'text-[#38BDF8]',
                )}
              />
              {!collapsed && (
                <>
                  <span className="flex-1 truncate text-left">{label}</span>
                  {showLiveDot && (
                    <span
                      title={isDirty ? 'Active lesson (unsaved)' : 'Active lesson'}
                      className={cn(
                        'h-2 w-2 rounded-full',
                        isDirty ? 'bg-amber-400' : 'bg-emerald-400',
                      )}
                    />
                  )}
                </>
              )}
            </button>
          );
        })}
      </nav>

      {/* Expand button when collapsed */}
      {!mobile && collapsed && (
        <div className="border-t border-white/10 p-2">
          <button
            type="button"
            aria-label="Expand sidebar"
            title="Expand sidebar"
            onClick={() => setSidebarCollapsed(false)}
            className="flex w-full items-center justify-center rounded-xl p-2 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Workspace academic badge */}
      {!collapsed && (
        <div className="border-t border-white/10 p-3">
          <div className="rounded-2xl border border-white/10 bg-[#13243B]/80 p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-[#38BDF8]" />
              <span>Academic Workspace</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
              100% browser-local HTML authoring with atomic MathJax protection.
            </p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside
        aria-label="Primary sidebar"
        className={cn(
          'hidden shrink-0 border-r border-[#1E3A5F]/60 transition-all duration-300 md:block',
          isSidebarCollapsed ? 'w-[72px]' : 'w-64',
        )}
      >
        {renderNavContent(isSidebarCollapsed)}
      </aside>

      {isMobileNavOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-[#081426]/60 backdrop-blur-sm animate-in fade-in-0"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl animate-in slide-in-from-left">
            {renderNavContent(false, true)}
          </aside>
        </div>
      )}
    </>
  );
};
