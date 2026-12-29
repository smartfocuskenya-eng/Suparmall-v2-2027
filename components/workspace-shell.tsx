'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { ROLE_LABELS } from '@/lib/constants';
import type { Role } from '@/lib/types';
import { isNavActive, type NavGroup } from './nav';
import { useSession } from './providers';
import { Loading } from './ui';

interface WorkspaceShellProps {
  title: string;
  subtitle?: string;
  nav: NavGroup[];
  roles: Role[];
  workspaceName: string;
  actions?: ReactNode;
  children: ReactNode;
}

function SidebarNav({ nav, pathname }: { nav: NavGroup[]; pathname: string }) {
  return (
    <nav aria-label="Workspace navigation">
      {nav.map((group) => (
        <div key={group.label} className="ws-group">
          <div className="ws-group-label">{group.label}</div>
          {group.items.map((item) => (
            <Link key={item.href} href={item.href} className={isNavActive(pathname, item.href) ? 'active' : ''} aria-current={isNavActive(pathname, item.href) ? 'page' : undefined}>
              {item.label}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}

/**
 * Role-aware shell used by the account, provider, agent, admin and general
 * workspace areas. Access is enforced by the API; this shell simply avoids
 * showing screens to people who cannot use them.
 */
export function WorkspaceShell({ title, subtitle, nav, roles, workspaceName, actions, children }: WorkspaceShellProps) {
  const pathname = usePathname();
  const { user, loading } = useSession();

  if (loading) {
    return (
      <div className="page">
        <div className="container container-wide"><Loading label="Checking your session…" /></div>
      </div>
    );
  }

  if (!user) {
    const next = encodeURIComponent(pathname || '/account');
    return (
      <div className="page">
        <div className="container" style={{ maxWidth: 640 }}>
          <div className="card">
            <p className="eyebrow">{workspaceName}</p>
            <h1>Sign in to continue</h1>
            <p className="muted">This area shows private bookings, listings or records linked to your Suparmall account. Sign in and you will be brought straight back here.</p>
            <div className="row mt-2">
              <Link href={`/signin?next=${next}`} className="btn btn-primary">Sign in</Link>
              <Link href="/register" className="btn btn-outline">Create an account</Link>
            </div>
            <p className="note mt-2">Demo accounts are listed on the sign-in page for this reference build.</p>
          </div>
        </div>
      </div>
    );
  }

  if (!roles.includes(user.role)) {
    const home = user.role === 'PROVIDER_OWNER' || user.role === 'PROVIDER_STAFF' ? '/provider' : user.role === 'AGENT' ? '/agent' : ['ADMIN', 'SUPER_ADMIN', 'FINANCE', 'REVIEWER'].includes(user.role) ? '/admin' : '/account';
    return (
      <div className="page">
        <div className="container" style={{ maxWidth: 640 }}>
          <div className="card">
            <p className="eyebrow">{workspaceName}</p>
            <h1>You don&apos;t have access to this workspace</h1>
            <p className="muted">
              You are signed in as <strong>{user.name}</strong> ({ROLE_LABELS[user.role] ?? user.role}). This area needs a different role. If you believe this is wrong, contact a platform administrator.
            </p>
            <div className="row mt-2">
              <Link href={home} className="btn btn-primary">Go to my workspace</Link>
              <Link href="/help" className="btn btn-outline">Get help</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container container-wide">
        <div className="sidebar-layout">
          <aside className="ws-sidebar">
            <div className="ws-title">
              <strong>{workspaceName}</strong>
              <span>{user.name} · {ROLE_LABELS[user.role] ?? user.role}</span>
            </div>
            <SidebarNav nav={nav} pathname={pathname} />
          </aside>
          <div>
            <details className="disclosure ws-mobile-nav">
              <summary>Workspace menu</summary>
              <div className="disclosure-body">
                <SidebarNav nav={nav} pathname={pathname} />
              </div>
            </details>
            <div className="ws-topbar">
              <div>
                <h1>{title}</h1>
                {subtitle ? <p>{subtitle}</p> : null}
              </div>
              {actions ? <div className="row no-print">{actions}</div> : null}
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
