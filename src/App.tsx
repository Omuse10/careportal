import { useState } from 'react';
import { AuthProvider, useAuth } from '@/store/AuthContext';
import { DataProvider } from '@/store/DataContext';
import { LoginPage } from '@/pages/LoginPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { Layout, type Page } from '@/components/Layout';
import { Dashboard } from '@/pages/Dashboard';
import { ChildrenProfiles } from '@/pages/ChildrenProfiles';
import { Professionals } from '@/pages/Professionals';
import { Messages } from '@/pages/Messages';
import { Appointments } from '@/pages/Appointments';
import { ChildProfile } from '@/pages/ChildProfile';
import { AccountSettings } from '@/pages/AccountSettings';
import { AuditLog } from '@/pages/AuditLog';
import { Loader2 } from 'lucide-react';

function AppContent() {
  const { authUser, loading, passwordRecovery } = useAuth();
  const [page, setPage] = useState<Page>('dashboard');
  const [openChildId, setOpenChildId] = useState<string | null>(null);
  const [authScreen, setAuthScreen] = useState<'signIn' | 'forgotPassword'>(() =>
    window.location.pathname === '/reset-password' ? 'forgotPassword' : 'signIn'
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-sand-50">
        <Loader2 className="w-8 h-8 text-teal-600 animate-spin" />
      </div>
    );
  }

  if (!authUser) {
    if (authScreen === 'forgotPassword') {
      return (
        <ForgotPasswordPage
          onBackToSignIn={() => {
            window.history.replaceState({}, '', '/');
            setAuthScreen('signIn');
          }}
        />
      );
    }
    return <LoginPage onForgotPassword={() => setAuthScreen('forgotPassword')} />;
  }

  // The reset email link signs the user in with a recovery session — show the
  // set-new-password screen instead of the dashboard until they finish.
  if (passwordRecovery) {
    return <ResetPasswordPage />;
  }

  const navigate = (p: Page) => {
    setOpenChildId(null);
    setPage(p);
  };

  const openChild = (childId: string) => {
    setOpenChildId(childId);
    setPage('children');
  };

  return (
    <Layout current={page} onNavigate={navigate}>
      {openChildId ? (
        <ChildProfile childId={openChildId} onBack={() => setOpenChildId(null)} />
      ) : (
        <>
          {page === 'dashboard' && <Dashboard onNavigate={navigate} onOpenChild={openChild} />}
          {page === 'children' && <ChildrenProfiles onOpenChild={openChild} />}
          {page === 'professionals' && <Professionals />}
          {page === 'messages' && <Messages />}
          {page === 'appointments' && <Appointments onOpenChild={openChild} />}
          {page === 'settings' && <AccountSettings />}
          {page === 'audit' && <AuditLog />}
        </>
      )}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <DataProvider>
        <AppContent />
      </DataProvider>
    </AuthProvider>
  );
}
