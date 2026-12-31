'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useApi } from '@/components/hooks';
import { WorkspaceShell } from '@/components/workspace-shell';
import { ALL_ROLES, WORKSPACE_NAV } from '@/components/nav';
import { PlatformRecordsPanel, RECORD_MODULE_META } from '@/components/pages/records-module';
import { Alert, Empty, ErrorBox, Loading } from '@/components/ui';

/* eslint-disable @typescript-eslint/no-explicit-any */

export function WorkspaceShellFrame({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <WorkspaceShell
      title={title}
      subtitle={subtitle}
      nav={WORKSPACE_NAV}
      roles={ALL_ROLES}
      workspaceName="My workspace"
      actions={actions}
    >
      {children}
    </WorkspaceShell>
  );
}

/**
 * Personal workspace overview. Counts are the real per-module totals returned
 * by the records API for records the signed-in account is allowed to see.
 */
export function WorkspaceOverviewPage() {
  const state = useApi<{ data: any[]; counts: Record<string, number>; canManage: boolean }>(
    '/api/v1/platform/records?page=1&pageSize=5',
  );
  const data = state.data;
  const links = [
    { href: '/workspace/tasks', module: 'tasks' },
    { href: '/workspace/projects', module: 'projects' },
    { href: '/workspace/approvals', module: 'approvals' },
    { href: '/workspace/exceptions', module: 'exceptions' },
    { href: '/workspace/packages', module: 'packages' },
    { href: '/workspace/subscriptions', module: 'subscriptions' },
    { href: '/workspace/auctions', module: 'auctions' },
  ];

  return (
    <WorkspaceShellFrame
      title="My workspace"
      subtitle="Operational registers you have access to. Records here track work; they do not move money, deliver goods or change a booking by themselves."
      actions={<Link href="/account" className="btn btn-outline btn-sm">My account</Link>}
    >
      {state.loading && !data ? <Loading label="Loading workspace…" /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {data ? (
        <>
          {!data.canManage ? (
            <Alert tone="info" title="Limited access">
              You can view registers available to your account and update records assigned to you by name. Platform staff have full management access.
            </Alert>
          ) : null}
          <div className="grid grid-3">
            {links.map((l) => {
              const meta = RECORD_MODULE_META[l.module];
              return (
                <div key={l.href} className="card">
                  <div className="row-between">
                    <h3 style={{ margin: 0 }}>{meta?.title ?? l.module}</h3>
                    <span className="badge badge-outline">{data.counts[l.module] ?? 0}</span>
                  </div>
                  <p className="small muted">{meta?.description}</p>
                  <Link href={l.href} className="btn btn-outline btn-sm">Open {meta?.title ?? l.module}</Link>
                </div>
              );
            })}
          </div>
          {data.data.length === 0 ? (
            <Empty title="No records yet">
              <p>Use the registers above to create the first task, project or operational record you have permission to manage.</p>
            </Empty>
          ) : null}
        </>
      ) : null}
    </WorkspaceShellFrame>
  );
}

export function WorkspaceRegisterPage({
  module,
  title,
  subtitle,
}: {
  module: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <WorkspaceShellFrame title={title} subtitle={subtitle}>
      <PlatformRecordsPanel module={module} heading={false} />
    </WorkspaceShellFrame>
  );
}

export function WorkspaceReportsPage() {
  return (
    <WorkspaceShellFrame title="Reports" subtitle="Reporting entry points for your role.">
      <div className="card">
        <h3>Where to find reports</h3>
        <p className="muted">
          Personal booking records live under My account. Provider, agent and platform reports are available in the
          workspace for the matching role.
        </p>
        <div className="row">
          <Link href="/account/bookings" className="btn btn-primary btn-sm">My bookings</Link>
          <Link href="/provider/reports" className="btn btn-outline btn-sm">Provider reports</Link>
          <Link href="/agent/reports" className="btn btn-outline btn-sm">Agent reports</Link>
          <Link href="/admin" className="btn btn-outline btn-sm">Admin console</Link>
        </div>
      </div>
    </WorkspaceShellFrame>
  );
}

export function WorkspaceNotificationsPage() {
  return (
    <WorkspaceShellFrame title="Notifications" subtitle="Personal notification inbox.">
      <div className="card">
        <Alert tone="info" title="No personal notification inbox in this build">
          This build does not expose a per-account notification inbox. Booking confirmations, payment states and
          provider messages are visible in My account; platform notification delivery logs are available to staff in
          the admin console.
        </Alert>
        <div className="row mt-2">
          <Link href="/account/bookings" className="btn btn-primary btn-sm">My bookings</Link>
          <Link href="/account/messages" className="btn btn-outline btn-sm">My messages</Link>
          <Link href="/admin/notifications" className="btn btn-outline btn-sm">Admin notification log</Link>
        </div>
      </div>
    </WorkspaceShellFrame>
  );
}
