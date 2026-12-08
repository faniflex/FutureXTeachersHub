import React, { useState } from 'react';
import {
  Code2,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useDocument } from '@/hooks/useDocument';
import { useEditorStore } from '@/store/editorStore';
import { cn } from '@/utils/cn';

export const SettingsView: React.FC = () => {
  const teacherName = useEditorStore((s) => s.teacherName);
  const teacherRole = useEditorStore((s) => s.teacherRole);
  const setTeacherProfile = useEditorStore((s) => s.setTeacherProfile);
  const theme = useEditorStore((s) => s.theme);
  const setTheme = useEditorStore((s) => s.setTheme);
  const runScripts = useEditorStore((s) => s.runScripts);
  const protectMath = useEditorStore((s) => s.protectMath);
  const setProtectMath = useEditorStore((s) => s.setProtectMath);

  const { toggleDocumentScripts } = useDocument();

  const [nameInput, setNameInput] = useState(teacherName);
  const [roleInput, setRoleInput] = useState(teacherRole);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setTeacherProfile(nameInput, roleInput);
    toast.success('Educator profile updated.');
  };

  return (
    <div className="h-full overflow-y-auto p-4 pb-24 sm:p-6 lg:p-8 animate-fx-fade-up">
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0066FF] dark:text-[#38BDF8]">
            <Settings className="h-3.5 w-3.5" />
            Workspace Preferences
          </div>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
            FutureX Platform & Authoring Settings
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Customize your educator profile, workspace theme, and HTML authoring
            safety controls.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Teacher Profile */}
          <form onSubmit={handleSaveProfile} className="fx-card space-y-4 p-6">
            <div className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-[#0066FF] dark:text-[#38BDF8]" />
              <h3 className="text-base font-bold text-foreground">
                Educator Profile
              </h3>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fx-teacher-name">Display Name</Label>
              <input
                id="fx-teacher-name"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="h-10 w-full rounded-xl border bg-muted/40 px-3 text-sm text-foreground focus:border-[#0066FF] focus:bg-card focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fx-teacher-role">Department / Role</Label>
              <input
                id="fx-teacher-role"
                value={roleInput}
                onChange={(e) => setRoleInput(e.target.value)}
                className="h-10 w-full rounded-xl border bg-muted/40 px-3 text-sm text-foreground focus:border-[#0066FF] focus:bg-card focus:outline-none"
              />
            </div>

            <Button type="submit">Save Profile</Button>
          </form>

          {/* Theme & Appearance */}
          <section className="fx-card space-y-4 p-6">
            <h3 className="text-base font-bold text-foreground">
              Appearance & Theme
            </h3>
            <p className="text-xs text-muted-foreground">
              Switch between crisp Daylight Academic White and our deep Navy
              Dark Mode (#081426 / #0A2540 / #13243B).
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={cn(
                  'flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-all',
                  theme === 'light'
                    ? 'border-[#0066FF] bg-[#0066FF]/10 ring-2 ring-[#0066FF]/20'
                    : 'bg-muted/30 hover:bg-accent/50',
                )}
              >
                <Sun className="h-5 w-5 text-[#0066FF]" />
                <div className="text-sm font-bold text-foreground">
                  Light Mode
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Clean bright classroom canvas
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={cn(
                  'flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-all',
                  theme === 'dark'
                    ? 'border-[#38BDF8] bg-[#13243B] text-white ring-2 ring-[#38BDF8]/30'
                    : 'bg-[#081426] text-slate-100 hover:border-[#38BDF8]/50',
                )}
              >
                <Moon className="h-5 w-5 text-[#38BDF8]" />
                <div className="text-sm font-bold">Dark Navy</div>
                <div className="text-[11px] text-slate-300">
                  Deep #081426 with blue glow
                </div>
              </button>
            </div>
          </section>
        </div>

        {/* Document Safety & MathJax */}
        <section className="fx-card space-y-4 p-6">
          <h3 className="text-base font-bold text-foreground">
            Document Authoring & Safety Defaults
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3 rounded-2xl border bg-muted/30 p-4">
              <div className="space-y-0.5">
                <Label
                  htmlFor="fx-settings-scripts"
                  className="flex items-center gap-1.5 text-sm font-medium"
                >
                  <Code2 className="h-4 w-4 text-[#0066FF] dark:text-[#38BDF8]" />
                  Run Document Scripts
                </Label>
                <p className="text-xs text-muted-foreground">
                  MathJax always runs. Toggle custom inline scripts inside the
                  sandbox.
                </p>
              </div>
              <Switch
                id="fx-settings-scripts"
                checked={runScripts}
                onCheckedChange={toggleDocumentScripts}
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border bg-muted/30 p-4">
              <div className="space-y-0.5">
                <Label
                  htmlFor="fx-settings-math"
                  className="flex items-center gap-1.5 text-sm font-medium"
                >
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                  Lock Math Expressions
                </Label>
                <p className="text-xs text-muted-foreground">
                  Protect MathJax equations as atomic units during inline editing.
                </p>
              </div>
              <Switch
                id="fx-settings-math"
                checked={protectMath}
                onCheckedChange={setProtectMath}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
