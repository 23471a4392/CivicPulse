import { useRef, useState } from 'react';
import {
  Database,
  Download,
  Moon,
  RotateCcw,
  Sun,
  Upload,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/Overlays';
import { Button, Card, FieldWrapper, Select } from '@/components/ui/Primitives';
import { PageHeader } from '@/components/ui/States';
import { useCivicPulse } from '@/context/StoreContext';
import { navigateTo } from '@/lib/router';
import { getStorageUsageBytes } from '@/services/storageService';
import { downloadTextFile } from '@/utils/format';

export function SettingsPage() {
  const {
    data,
    updateSettings,
    updateAIConfig,
    resetDemoData,
    importBackupJson,
    pushToast,
  } = useCivicPulse();
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const storage = getStorageUsageBytes();
  const usedKb = (storage.usedBytes / 1024).toFixed(1);
  const usedPct = Math.min(
    100,
    Math.round((storage.usedBytes / storage.quotaEstimateBytes) * 100),
  );

  const handleExportBackup = () => {
    downloadTextFile(
      `civicpulse-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(data, null, 2),
      'application/json',
    );
    pushToast({ tone: 'success', title: 'Full JSON backup downloaded' });
  };

  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importBackupJson(reader.result);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        eyebrow="System Preferences"
        title="Settings & Data Controls"
        description="Configure visual theme, table density, SLA sweep automation, JSON backups, and demo dataset resets."
      />

      <div className="grid gap-5 md:grid-cols-2">
        <Card className="space-y-4">
          <h2 className="font-display text-sm font-bold cp-text-primary">Appearance &amp; Layout</h2>
          <div className="flex items-center justify-between rounded-md border cp-divider bg-ivory-100/70 p-3 dark:bg-charcoal-850">
            <div>
              <p className="text-xs font-semibold cp-text-primary">Workspace Theme</p>
              <p className="text-[11px] cp-text-muted">
                {data.settings.theme === 'ivory'
                  ? 'Signature Charcoal Rail + Warm Ivory'
                  : 'Deep Charcoal Night Mode'}
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              leftIcon={
                data.settings.theme === 'ivory' ? (
                  <Moon className="h-3.5 w-3.5" />
                ) : (
                  <Sun className="h-3.5 w-3.5" />
                )
              }
              onClick={() =>
                updateSettings({
                  theme: data.settings.theme === 'ivory' ? 'charcoal' : 'ivory',
                })
              }
            >
              Toggle
            </Button>
          </div>

          <label className="flex items-center justify-between gap-3 rounded-md border cp-divider p-3 cursor-pointer">
            <div>
              <p className="text-xs font-semibold cp-text-primary">Compact Management Tables</p>
              <p className="text-[11px] cp-text-muted">Reduce cell padding for higher row density</p>
            </div>
            <input
              type="checkbox"
              checked={data.settings.compactTables}
              onChange={(e) => updateSettings({ compactTables: e.target.checked })}
              className="h-4 w-4 accent-emerald-600"
            />
          </label>
        </Card>

        <Card className="space-y-4">
          <h2 className="font-display text-sm font-bold cp-text-primary">Automation Schedule</h2>
          <label className="flex items-center justify-between gap-3 rounded-md border cp-divider p-3 cursor-pointer">
            <div>
              <p className="text-xs font-semibold cp-text-primary">Auto-Run SLA Sweep</p>
              <p className="text-[11px] cp-text-muted">
                Automatically escalate overdue complaints periodically
              </p>
            </div>
            <input
              type="checkbox"
              checked={data.aiConfig.autoRunSweep}
              onChange={(e) =>
                updateAIConfig({ ...data.aiConfig, autoRunSweep: e.target.checked })
              }
              className="h-4 w-4 accent-emerald-600"
            />
          </label>

          <FieldWrapper label="Sweep Interval">
            <Select
              value={String(data.settings.autoSweepIntervalSeconds)}
              onChange={(e) =>
                updateSettings({ autoSweepIntervalSeconds: Number(e.target.value) })
              }
            >
              <option value="30">Every 30 seconds</option>
              <option value="60">Every 60 seconds (Default)</option>
              <option value="180">Every 3 minutes</option>
              <option value="300">Every 5 minutes</option>
            </Select>
          </FieldWrapper>
        </Card>
      </div>

      {/* LocalStorage & Backups */}
      <Card className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-emerald-600" />
            <div>
              <h2 className="font-display text-sm font-bold cp-text-primary">
                LocalStorage Persistence &amp; Backup
              </h2>
              <p className="text-xs cp-text-muted">
                All complaints, uploaded thumbnails, rules, and notifications remain inside your
                browser.
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-semibold cp-text-primary cp-tabular">
            {usedKb} KB used
          </span>
        </div>

        <div className="space-y-1">
          <div className="h-2 w-full overflow-hidden rounded-full bg-ivory-200 dark:bg-charcoal-800">
            <div className="h-full bg-emerald-600" style={{ width: `${Math.max(2, usedPct)}%` }} />
          </div>
          <p className="text-[11px] cp-text-muted">
            Estimated {usedPct}% of ~5 MB browser quota · {data.complaints.length} complaints ·{' '}
            {data.notifications.length} notifications
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 border-t cp-divider pt-4">
          <Button
            size="sm"
            variant="outline"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={handleExportBackup}
          >
            Export JSON Backup
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleImportFile(file);
              e.target.value = '';
            }}
          />
          <Button
            size="sm"
            variant="outline"
            leftIcon={<Upload className="h-3.5 w-3.5" />}
            onClick={() => fileRef.current?.click()}
          >
            Import Backup
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => navigateTo('/login')}
          >
            Switch Demo Role
          </Button>
        </div>
      </Card>

      {/* Danger Zone: Reset Demo Data */}
      <Card className="!border-brick-600/35 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-sm font-bold text-brick-700 dark:text-brick-100">
              Reset Demo Data
            </h2>
            <p className="text-xs cp-text-muted">
              Clears custom complaints, remarks, and overrides, restoring the original 30 realistic
              demo complaints across all departments and wards.
            </p>
          </div>
          <Button
            size="sm"
            variant="danger"
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={() => setConfirmReset(true)}
          >
            Reset Demo Data
          </Button>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmReset}
        title="Reset all demo data?"
        message="This replaces your current browser LocalStorage state with the default 30 seeded complaints, notifications, AI rules, and logs. Export a JSON backup first if you want to keep custom entries."
        confirmLabel="Yes, Reset Data"
        onConfirm={resetDemoData}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
