import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  ClipboardList,
  Cpu,
  FilePlus2,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  SearchCheck,
  Settings,
  Shield,
  Sun,
  UserCircle2,
  X,
  Zap,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { NotificationBell } from '@/components/layout/NotificationBell';
import { useCivicPulse } from '@/context/StoreContext';
import { navigateTo } from '@/lib/router';
import { classNames } from '@/utils/format';

interface NavItem {
  label: string;
  path: string;
  icon: typeof Home;
  badge?: number;
  badgeTone?: 'ember' | 'brick';
}

interface AppShellProps {
  role: 'citizen' | 'admin';
  currentPath: string;
  children: React.ReactNode;
}

export function AppShell({ role, currentPath, children }: AppShellProps) {
  const {
    data,
    session,
    unreadCount,
    activeEscalationCount,
    storageError,
    updateSettings,
    runSweep,
    logout,
  } = useCivicPulse();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isDark = data.settings.theme === 'charcoal';

  const citizenNav: NavItem[] = [
    { label: 'Home', path: '/', icon: Home },
    { label: 'Citizen Dashboard', path: '/citizen', icon: LayoutDashboard },
    { label: 'Report an Issue', path: '/citizen/report', icon: FilePlus2 },
    { label: 'My Complaints', path: '/citizen/complaints', icon: ClipboardList },
    { label: 'Track Complaint', path: '/citizen/track', icon: SearchCheck },
  ];

  const adminNav: NavItem[] = [
    { label: 'Overview', path: '/admin', icon: LayoutDashboard },
    {
      label: 'Complaint Management',
      path: '/admin/complaints',
      icon: ClipboardList,
      badge: activeEscalationCount > 0 ? activeEscalationCount : undefined,
      badgeTone: 'brick',
    },
    { label: 'AI Intelligence', path: '/admin/ai', icon: Cpu },
    { label: 'Departments', path: '/admin/departments', icon: Building2 },
    { label: 'Automation Center', path: '/admin/automation', icon: Zap },
    { label: 'Analytics & Insights', path: '/admin/insights', icon: BarChart3 },
    {
      label: 'Notifications',
      path: '/admin/notifications',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
      badgeTone: 'ember',
    },
    { label: 'Settings', path: '/admin/settings', icon: Settings },
  ];

  const navItems = role === 'admin' ? adminNav : citizenNav;

  const isActive = (itemPath: string) => {
    if (itemPath === '/') return currentPath === '/';
    if (itemPath === '/citizen' || itemPath === '/admin') return currentPath === itemPath;
    return currentPath === itemPath || currentPath.startsWith(`${itemPath}/`);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-charcoal-900 text-ivory-100">
      <div className="flex h-16 items-center justify-between border-b border-charcoal-700/80 px-4">
        <button type="button" onClick={() => navigateTo('/')} aria-label="Go to landing page">
          <BrandLogo tone="light" />
        </button>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close sidebar"
          className="rounded p-1 text-charcoal-400 hover:text-ivory-50 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-charcoal-800">
        <span className="inline-flex items-center gap-1.5 rounded bg-charcoal-800 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-300">
          {role === 'admin' ? <Shield className="h-3 w-3" /> : <UserCircle2 className="h-3 w-3" />}
          {role === 'admin' ? 'Admin Workspace' : 'Citizen Portal'}
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5" aria-label="Sidebar navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                navigateTo(item.path);
              }}
              className={classNames(
                'flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-[13px] font-medium transition-colors',
                active
                  ? 'bg-emerald-600/20 text-ivory-50 ring-1 ring-inset ring-emerald-500/40'
                  : 'text-charcoal-300 hover:bg-charcoal-800 hover:text-ivory-50',
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={classNames(
                    'h-4 w-4 shrink-0',
                    active ? 'text-emerald-400' : 'text-charcoal-400',
                  )}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span
                  className={classNames(
                    'rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none',
                    item.badgeTone === 'brick'
                      ? 'bg-brick-600 text-ivory-50'
                      : 'bg-ember-600 text-ivory-50',
                  )}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-charcoal-800 p-3 space-y-2">
        <button
          type="button"
          onClick={() => {
            setDrawerOpen(false);
            navigateTo(role === 'admin' ? '/citizen' : '/admin');
          }}
          className="flex w-full items-center justify-center gap-1.5 rounded-md border border-charcoal-700 bg-charcoal-850 px-3 py-1.5 text-xs font-medium text-ivory-200 hover:bg-charcoal-800"
        >
          <Activity className="h-3.5 w-3.5 text-emerald-400" />
          Switch to {role === 'admin' ? 'Citizen Portal' : 'Admin Console'}
        </button>

        <div className="flex items-center justify-between gap-2 rounded-md bg-charcoal-850/90 px-2.5 py-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-ivory-100">
              {session?.name ?? (role === 'admin' ? 'Vikram Deshmukh' : 'Ananya Reddy')}
            </p>
            <p className="truncate text-[10px] text-charcoal-400">
              {session?.title ?? session?.ward ?? 'Demo Session'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigateTo('/');
            }}
            aria-label="Sign out"
            title="Sign out"
            className="rounded p-1.5 text-charcoal-400 hover:bg-charcoal-800 hover:text-ivory-50"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-ivory-100 dark:bg-charcoal-950">
      {/* Desktop persistent sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-charcoal-800 lg:block lg:sticky lg:top-0 lg:h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile slide-over sidebar */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden bg-charcoal-950/65"
          onClick={() => setDrawerOpen(false)}
        >
          <aside className="h-full w-64 shadow-drawer" onClick={(e) => e.stopPropagation()}>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main workspace column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b cp-divider bg-ivory-50/95 px-4 backdrop-blur-md dark:bg-charcoal-900/95 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-md border cp-divider p-2 text-charcoal-700 hover:bg-ivory-200 dark:text-ivory-100 dark:hover:bg-charcoal-800 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs cp-text-muted">
              <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              <span className="font-mono text-[11px] uppercase tracking-wide">
                Live Local Store
              </span>
              <span className="text-charcoal-400">·</span>
              <span className="cp-tabular">
                {data.complaints.length} complaints tracked
              </span>
              {activeEscalationCount > 0 && (
                <>
                  <span className="text-charcoal-400">·</span>
                  <button
                    type="button"
                    onClick={() =>
                      navigateTo(
                        role === 'admin' ? '/admin/complaints?filter=overdue' : '/citizen/complaints',
                      )
                    }
                    className="font-semibold text-brick-700 hover:underline dark:text-brick-100"
                  >
                    {activeEscalationCount} escalated
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {role === 'admin' && (
              <button
                type="button"
                onClick={() => runSweep(false)}
                className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-md border cp-divider bg-ivory-50 px-3 text-xs font-medium cp-text-primary hover:bg-ivory-200 dark:bg-charcoal-850 dark:hover:bg-charcoal-800"
                title="Run SLA monitoring, auto-escalation, and duplicate scan now"
              >
                <RefreshCw className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                Run SLA Sweep
              </button>
            )}
            <button
              type="button"
              onClick={() => updateSettings({ theme: isDark ? 'ivory' : 'charcoal' })}
              aria-label={isDark ? 'Switch to Ivory theme' : 'Switch to Charcoal theme'}
              className="flex h-9 w-9 items-center justify-center rounded-md border cp-divider bg-ivory-50 text-charcoal-700 hover:bg-ivory-200 dark:bg-charcoal-850 dark:text-ivory-100 dark:hover:bg-charcoal-800"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <NotificationBell role={role} />
          </div>
        </header>

        {storageError && (
          <div className="border-b border-brick-600/30 bg-brick-50 px-4 py-2 text-xs text-brick-700 sm:px-6">
            Storage warning: {storageError}. Consider removing large attached images or exporting a
            backup in Settings.
          </div>
        )}

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 lg:px-7">
          <div className="animate-fade-in">{children}</div>
        </main>
      </div>
    </div>
  );
}
