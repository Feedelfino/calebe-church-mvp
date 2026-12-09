import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Calendar,
  ShieldAlert,
  BookOpen,
  FileText,
  Wallet,
  Music,
  LogOut,
  Church,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import type { SystemRole } from '../../types/auth';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  allowedRoles: SystemRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Agenda Unificada',
    to: '/dashboard/agenda',
    icon: Calendar,
    allowedRoles: ['MASTER', 'ADMIN', 'SECRETARIADO', 'OFICIAIS', 'LOUVOR', 'FINANCEIRO'],
  },
  {
    label: 'Painel Master',
    to: '/dashboard/master',
    icon: ShieldAlert,
    allowedRoles: ['MASTER'],
  },
  {
    label: 'Área Pastoral',
    to: '/dashboard/pastoral',
    icon: BookOpen,
    allowedRoles: ['MASTER', 'ADMIN'],
  },
  {
    label: 'Editor de Sermões',
    to: '/dashboard/sermoes',
    icon: FileText,
    allowedRoles: ['MASTER', 'ADMIN', 'OFICIAIS', 'SECRETARIADO'],
  },
  {
    label: 'Tesouraria',
    to: '/dashboard/financeiro',
    icon: Wallet,
    allowedRoles: ['MASTER', 'ADMIN', 'FINANCEIRO'],
  },
  {
    label: 'Louvor',
    to: '/dashboard/louvor',
    icon: Music,
    allowedRoles: ['MASTER', 'ADMIN', 'SECRETARIADO', 'OFICIAIS', 'LOUVOR', 'FINANCEIRO'],
  },
];

export function DashboardLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!user) return null;

  const visibleItems = NAV_ITEMS.filter((item) => item.allowedRoles.includes(user.role));

  async function handleLogout() {
    await signOut();
    navigate('/login');
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Fundo escuro no mobile quando a gaveta lateral abre */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
        />
      )}

      {/* Menu Lateral (Drawer no Mobile / Fixo no Desktop) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-calebe-navy text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Church className="h-6 w-6 text-calebe-gold" />
            <span className="font-bold tracking-tight">Calebe ERP</span>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:text-white lg:hidden"
            aria-label="Fechar menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Crachá do Usuário Autenticado */}
        <div className="border-b border-slate-800 px-5 py-4">
          <p className="truncate text-sm font-semibold text-white">{user.fullName}</p>
          <div className="mt-1 flex items-center gap-2 text-xs">
            <span className="rounded bg-calebe-blue px-2 py-0.5 font-medium text-blue-100">
              {user.role}
            </span>
            {user.internalCode && (
              <span className="font-mono text-amber-400">{user.internalCode}</span>
            )}
          </div>
        </div>

        {/* Links filtrados por RBAC */}
        <nav className="flex-1 space-y-1 px-3 py-4">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-calebe-blue text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-3">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-300 transition hover:bg-red-950/50 hover:text-red-200"
          >
            <LogOut className="h-4 w-4" />
            <span>Sair do Sistema</span>
          </button>
        </div>
      </aside>

      {/* Área Principal */}
      <div className="flex flex-1 flex-col">
        {/* Barra Superior Mobile */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100"
            aria-label="Abrir menu"
          >
            <Menu className="h-6 w-6" />
          </button>
          <span className="text-sm font-bold text-slate-900">Calebe Church ERP</span>
          <span className="font-mono text-xs font-semibold text-calebe-blue">
            {user.internalCode ?? user.role}
          </span>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}