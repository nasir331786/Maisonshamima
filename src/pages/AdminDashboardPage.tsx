import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Boxes,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Shield,
  ShoppingBag,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { AdminLoginView } from './admin/AdminLoginView';
import { AdminOverviewSection } from './admin/AdminOverviewSection';
import { AdminProductsSection } from './admin/AdminProductsSection';
import { AdminOrdersSection } from './admin/AdminOrdersSection';
import { AdminInventorySection } from './admin/AdminInventorySection';
import { AdminCustomersSection } from './admin/AdminCustomersSection';
import { AdminDiscountsSection } from './admin/AdminDiscountsSection';
import { AdminContentSection } from './admin/AdminContentSection';
import { AdminEnquiriesSection } from './admin/AdminEnquiriesSection';
import { AdminReportsSection } from './admin/AdminReportsSection';
import { AdminTeamSection } from './admin/AdminTeamSection';
import {
  ROLE_LABELS,
  type AdminRole,
  type AdminSectionId,
  type AdminUserSession,
} from './admin/AdminTypes';

interface NavItemConfig {
  id: AdminSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  allowedRoles: AdminRole[];
}

const ADMIN_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'overview',
    label: 'Dashboard Overview',
    icon: LayoutDashboard,
    allowedRoles: ['super_admin', 'manager', 'staff'],
  },
  {
    id: 'orders',
    label: 'Orders',
    icon: ShoppingBag,
    allowedRoles: ['super_admin', 'manager', 'staff'],
  },
  {
    id: 'products',
    label: 'Abaya Products',
    icon: Package,
    allowedRoles: ['super_admin', 'manager', 'staff'],
  },
  {
    id: 'inventory',
    label: 'Inventory',
    icon: Boxes,
    allowedRoles: ['super_admin', 'manager', 'staff'],
  },
  {
    id: 'customers',
    label: 'Customers',
    icon: Users,
    allowedRoles: ['super_admin', 'manager', 'staff'],
  },
  {
    id: 'enquiries',
    label: 'Enquiries & Chat',
    icon: MessageSquare,
    allowedRoles: ['super_admin', 'manager', 'staff'],
  },
  {
    id: 'discounts',
    label: 'Discounts & Offers',
    icon: Tag,
    allowedRoles: ['super_admin', 'manager'],
  },
  {
    id: 'content',
    label: 'Website & Videos',
    icon: FileText,
    allowedRoles: ['super_admin', 'manager'],
  },
  {
    id: 'reports',
    label: 'Reports & CSV',
    icon: BarChart3,
    allowedRoles: ['super_admin', 'manager'],
  },
  {
    id: 'team',
    label: 'Team & Activity',
    icon: Shield,
    allowedRoles: ['super_admin', 'manager'],
  },
];

export function AdminDashboardPage() {
  const { refreshCatalog, refreshSiteContent, refreshVideoConfig, showToast } = useStore();

  // Strictly in-memory session token (never persisted in localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AdminUserSession | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);
  const [hasRecoveryPasscode, setHasRecoveryPasscode] = useState(false);

  const [activeSection, setActiveSection] = useState<AdminSectionId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/admin/auth/status');
        if (!res.ok) return;
        const data = (await res.json()) as {
          ok?: boolean;
          setupRequired?: boolean;
          hasRecoveryPasscode?: boolean;
        };
        if (active) {
          setSetupRequired(Boolean(data.setupRequired));
          setHasRecoveryPasscode(Boolean(data.hasRecoveryPasscode));
        }
      } catch {
        // Ignore transient offline error
      } finally {
        if (active) setCheckingStatus(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleAuthenticated = (newToken: string, newUser: AdminUserSession) => {
    setToken(newToken);
    setUser(newUser);
    setSetupRequired(false);
    setActiveSection('overview');
  };

  const handleSignOut = () => {
    setToken(null);
    setUser(null);
    setActiveSection('overview');
  };

  if (checkingStatus) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#14120F] text-[#C2A477]">
        <p className="eyebrow text-[0.62rem] tracking-[0.3em]">
          Verifying Maison Shamima Atelier Session…
        </p>
      </div>
    );
  }

  if (!token || !user) {
    return (
      <AdminLoginView
        setupRequired={setupRequired}
        hasRecoveryPasscode={hasRecoveryPasscode}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const visibleNav = ADMIN_NAV_ITEMS.filter((item) => item.allowedRoles.includes(user.role));

  const handleSelectSection = (id: AdminSectionId) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F8F4EC] text-[#14120F] flex flex-col lg:flex-row">
      {/* Desktop Midnight Obsidian Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between bg-[#14120F] text-[#F8F4EC] border-r border-[#2D2720] print:hidden">
        <div>
          <div className="border-b border-[#2D2720] px-6 py-6">
            <p className="text-[0.58rem] uppercase tracking-[0.32em] text-[#C2A477]">
              MAISON SHAMIMA
            </p>
            <p className="mt-1 font-display text-xl tracking-wide text-[#F8F4EC]">
              Atelier Admin
            </p>
          </div>

          <nav aria-label="Admin navigation" className="px-3 py-4 space-y-1">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectSection(item.id)}
                  className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#C2A477] font-medium text-[#14120F]'
                      : 'text-[#D6CBB8] hover:bg-[#1E1A15] hover:text-[#F8F4EC]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-[#2D2720] p-5 space-y-4">
          <div>
            <p className="text-xs font-medium text-[#F8F4EC] truncate">{user.fullName}</p>
            <p className="text-[0.65rem] text-[#A89A84] truncate">{user.email}</p>
            <p className="mt-1 inline-block border border-[#806747] px-2 py-0.5 text-[0.54rem] uppercase tracking-[0.18em] text-[#C2A477]">
              {ROLE_LABELS[user.role]}
            </p>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <Link
              to="/"
              className="inline-flex items-center justify-between border border-[#3A332B] px-3 py-2 text-[0.62rem] uppercase tracking-[0.16em] text-[#D6CBB8] hover:border-[#C2A477] hover:text-[#F8F4EC]"
            >
              <span>Live Storefront</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center justify-between border border-[#3A332B] px-3 py-2 text-[0.62rem] uppercase tracking-[0.16em] text-[#D6CBB8] hover:border-[#9E3B46] hover:text-[#F5C7CC] cursor-pointer"
            >
              <span>Sign Out</span>
              <LogOut className="h-3 w-3" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header & Drawer */}
      <header className="flex items-center justify-between bg-[#14120F] px-4 py-3.5 text-[#F8F4EC] lg:hidden print:hidden">
        <div>
          <p className="text-[0.55rem] uppercase tracking-[0.28em] text-[#C2A477]">
            MAISON SHAMIMA
          </p>
          <p className="font-display text-lg text-[#F8F4EC]">Atelier Admin</p>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label="Toggle admin menu"
          className="border border-[#3A332B] p-2 text-[#F8F4EC] cursor-pointer"
        >
          {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </header>

      {mobileMenuOpen && (
        <div className="border-b border-[#2D2720] bg-[#14120F] px-4 pb-5 text-[#F8F4EC] lg:hidden print:hidden">
          <nav className="grid grid-cols-2 gap-1.5 pt-2">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectSection(item.id)}
                  className={`flex items-center gap-2 px-3 py-2 text-left text-xs cursor-pointer ${
                    isActive
                      ? 'bg-[#C2A477] font-medium text-[#14120F]'
                      : 'border border-[#2D2720] text-[#D6CBB8]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
          <div className="mt-4 flex items-center justify-between border-t border-[#2D2720] pt-3 text-xs">
            <span className="text-[#A89A84]">
              {user.fullName} · {ROLE_LABELS[user.role]}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="text-[#C2A477] underline cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Main Pearl Ivory Workspace */}
      <main className="flex-1 min-w-0 px-5 py-6 md:px-10 md:py-8">
        <div className="mx-auto max-w-6xl">
          {activeSection === 'overview' && (
            <AdminOverviewSection
              token={token}
              onNavigateSection={handleSelectSection}
              showToast={showToast}
            />
          )}

          {activeSection === 'products' && (
            <AdminProductsSection
              token={token}
              role={user.role}
              onCatalogMutated={refreshCatalog}
              showToast={showToast}
            />
          )}

          {activeSection === 'orders' && (
            <AdminOrdersSection
              token={token}
              onCatalogMutated={refreshCatalog}
              showToast={showToast}
            />
          )}

          {activeSection === 'inventory' && (
            <AdminInventorySection
              token={token}
              onCatalogMutated={refreshCatalog}
              showToast={showToast}
            />
          )}

          {activeSection === 'customers' && (
            <AdminCustomersSection token={token} showToast={showToast} />
          )}

          {activeSection === 'enquiries' && (
            <AdminEnquiriesSection token={token} role={user.role} showToast={showToast} />
          )}

          {activeSection === 'discounts' && (
            <AdminDiscountsSection token={token} showToast={showToast} />
          )}

          {activeSection === 'content' && (
            <AdminContentSection
              token={token}
              onContentSaved={refreshSiteContent}
              onVideoSaved={refreshVideoConfig}
              showToast={showToast}
            />
          )}

          {activeSection === 'reports' && (
            <AdminReportsSection token={token} showToast={showToast} />
          )}

          {activeSection === 'team' && (
            <AdminTeamSection
              token={token}
              role={user.role}
              currentUserId={user.id}
              showToast={showToast}
            />
          )}
        </div>
      </main>
    </div>
  );
}
