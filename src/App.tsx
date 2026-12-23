import { AppShell } from '@/components/layout/AppShell';
import { ToastContainer } from '@/components/ui/Overlays';
import { ErrorBoundary } from '@/components/ui/States';
import { CivicPulseProvider, useCivicPulse } from '@/context/StoreContext';
import { useHashRoute } from '@/lib/router';
import { AIIntelligencePage } from '@/pages/admin/AIIntelligencePage';
import { AdminOverviewPage } from '@/pages/admin/AdminOverviewPage';
import { AutomationCenterPage } from '@/pages/admin/AutomationCenterPage';
import { ComplaintManagementPage } from '@/pages/admin/ComplaintManagementPage';
import { DepartmentsPage } from '@/pages/admin/DepartmentsPage';
import { InsightsPage } from '@/pages/admin/InsightsPage';
import { NotificationsPage } from '@/pages/admin/NotificationsPage';
import { SettingsPage } from '@/pages/admin/SettingsPage';
import { CitizenDashboardPage } from '@/pages/citizen/CitizenDashboardPage';
import { MyComplaintsPage } from '@/pages/citizen/MyComplaintsPage';
import { ReportIssuePage } from '@/pages/citizen/ReportIssuePage';
import { TrackComplaintPage } from '@/pages/citizen/TrackComplaintPage';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';

function AppRouter() {
  const { route } = useHashRoute();
  const { toasts, dismissToast } = useCivicPulse();

  const renderPage = () => {
    const [root, sub, third] = route.segments;

    if (!root || root === '') {
      return <LandingPage />;
    }

    if (root === 'login') {
      return <LoginPage defaultRole={route.query.role} />;
    }

    if (root === 'citizen') {
      let content = <CitizenDashboardPage />;
      if (sub === 'report') content = <ReportIssuePage />;
      else if (sub === 'complaints') content = <MyComplaintsPage />;
      else if (sub === 'track') content = <TrackComplaintPage initialId={third} />;
      return (
        <AppShell role="citizen" currentPath={route.path}>
          {content}
        </AppShell>
      );
    }

    if (root === 'admin') {
      let content = <AdminOverviewPage />;
      if (sub === 'complaints') content = <ComplaintManagementPage query={route.query} />;
      else if (sub === 'ai') content = <AIIntelligencePage />;
      else if (sub === 'departments') content = <DepartmentsPage />;
      else if (sub === 'automation') content = <AutomationCenterPage />;
      else if (sub === 'insights') content = <InsightsPage />;
      else if (sub === 'notifications') content = <NotificationsPage />;
      else if (sub === 'settings') content = <SettingsPage />;
      return (
        <AppShell role="admin" currentPath={route.path}>
          {content}
        </AppShell>
      );
    }

    // Unknown route fallback to Landing Page
    return <LandingPage />;
  };

  return (
    <>
      {renderPage()}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <CivicPulseProvider>
        <AppRouter />
      </CivicPulseProvider>
    </ErrorBoundary>
  );
}

export default App;
