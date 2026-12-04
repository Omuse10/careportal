import type { ReactNode } from 'react';
import { Heart, LayoutDashboard, Users, MessageSquare, Calendar, LogOut, Menu, X, Settings, ClipboardList } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/store/AuthContext';
import { useData } from '@/store/DataContext';
import { Avatar } from '@/components/Avatar';

export type Page = 'dashboard' | 'children' | 'professionals' | 'messages' | 'appointments' | 'settings' | 'audit';

interface LayoutProps {
  current: Page;
  onNavigate: (page: Page) => void;
  children: ReactNode;
}

const navItems: { key: Page; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'children', label: "Children's Profiles", icon: Heart },
  { key: 'professionals', label: 'Professionals', icon: Users },
  { key: 'messages', label: 'Messages', icon: MessageSquare },
  { key: 'appointments', label: 'Appointments', icon: Calendar },
  { key: 'settings', label: 'Account Settings', icon: Settings },
];

const adminNavItems: { key: Page; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'audit', label: 'Audit Log', icon: ClipboardList },
];

export function Layout({ current, onNavigate, children }: LayoutProps) {
  const { profile, signOut } = useAuth();
  const { getPendingJoinRequests, getAllAppointments, getMyJoinRequests } = useData();
  const [mobileOpen, setMobileOpen] = useState(false);

  const pendingApts = getAllAppointments().filter((a) => a.status === 'Pending').length;
  const pendingJoinReqs = getPendingJoinRequests().length;
  const myPendingReqs = profile ? getMyJoinRequests(profile.id).filter((r) => r.status === 'Pending').length : 0;
  const isAdmin = profile?.isAdmin ?? false;

  const badgeCounts: Partial<Record<Page, number>> = {
    dashboard: isAdmin ? pendingJoinReqs : myPendingReqs,
    appointments: pendingApts,
  };

  const handleNav = (page: Page) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside
        className={`${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 fixed lg:sticky top-0 left-0 z-40 w-64 h-screen bg-white border-r border-sand-200 flex flex-col transition-transform duration-300`}
      >
        <div className="px-5 py-5 border-b border-sand-200">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-teal-600 rounded-xl flex items-center justify-center flex-shrink-0">
              <Heart className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="font-display font-bold text-sm text-sand-900 leading-tight">Collaborative Care</p>
              <p className="text-[11px] text-sand-500">Children's Portal</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 min-h-0 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map(({ key, label, icon: Icon }) => {
            const badge = badgeCounts[key];
            return (
              <button
                key={key}
                onClick={() => handleNav(key)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  current === key
                    ? 'bg-teal-50 text-teal-700'
                    : 'text-sand-600 hover:bg-sand-100 hover:text-sand-900'
                }`}
              >
                <Icon className="w-4.5 h-4.5 flex-shrink-0" />
                <span className="truncate flex-1 text-left">{label}</span>
                {badge != null && badge > 0 && (
                  <span className="flex items-center justify-center min-w-[20px] h-5 px-1.5 bg-rose-500 text-white text-[10px] font-bold rounded-full">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
          {isAdmin && (
            <>
              <div className="pt-3 pb-1 px-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-sand-400">Admin</p>
              </div>
              {adminNavItems.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  onClick={() => handleNav(key)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    current === key
                      ? 'bg-teal-50 text-teal-700'
                      : 'text-sand-600 hover:bg-sand-100 hover:text-sand-900'
                  }`}
                >
                  <Icon className="w-4.5 h-4.5 flex-shrink-0" />
                  <span className="truncate flex-1 text-left">{label}</span>
                </button>
              ))}
            </>
          )}
        </nav>

        <div className="px-3 py-4 border-t border-sand-200">
          {profile && (
            <div className="flex items-center gap-2.5 px-2 py-2 mb-2">
              <Avatar professional={profile} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-sand-900 truncate">{profile.fullName}</p>
                <p className="text-[11px] text-sand-500 truncate">{profile.role}</p>
              </div>
            </div>
          )}
          <button
            onClick={() => signOut()}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-sand-600 hover:bg-accent-50 hover:text-accent-600 transition-all"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-sand-900/30 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Main content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile header */}
        <header className="lg:hidden sticky top-0 z-20 bg-white border-b border-sand-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-teal-600 rounded-lg flex items-center justify-center">
              <Heart className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-bold text-sm text-sand-900">Care Portal</span>
          </div>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-lg hover:bg-sand-100 text-sand-600"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl mx-auto w-full">{children}</main>
      </div>
    </div>
  );
}
