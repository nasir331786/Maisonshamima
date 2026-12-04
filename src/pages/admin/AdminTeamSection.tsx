import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Shield, Trash2, X } from 'lucide-react';
import {
  adminFetch,
  formatAdminDateTime,
  ROLE_LABELS,
  type AdminActivityLog,
  type AdminRole,
  type AdminTeamMember,
} from './AdminTypes';

interface AdminTeamSectionProps {
  token: string;
  role: AdminRole;
  currentUserId: string;
  showToast: (title: string, description?: string) => void;
}

export function AdminTeamSection({
  token,
  role,
  currentUserId,
  showToast,
}: AdminTeamSectionProps) {
  const [users, setUsers] = useState<AdminTeamMember[]>([]);
  const [logs, setLogs] = useState<AdminActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [memberRole, setMemberRole] = useState<AdminRole>('staff');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const isSuperAdmin = role === 'super_admin';

  const loadTeamAndLogs = useCallback(async () => {
    setLoading(true);
    try {
      const promises: Promise<void>[] = [];
      if (isSuperAdmin) {
        promises.push(
          adminFetch<{ ok: boolean; users: AdminTeamMember[] }>('/api/admin/users', token).then(
            (r) => setUsers(r.users || [])
          )
        );
      }
      if (isSuperAdmin || role === 'manager') {
        promises.push(
          adminFetch<{ ok: boolean; logs: AdminActivityLog[] }>('/api/admin/activity', token).then(
            (r) => setLogs(r.logs || [])
          )
        );
      }
      await Promise.all(promises);
    } catch (err) {
      showToast('Could not load team data', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [token, role, isSuperAdmin, showToast]);

  useEffect(() => {
    void loadTeamAndLogs();
  }, [loadTeamAndLogs]);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    setSaving(true);
    try {
      await adminFetch('/api/admin/users', token, {
        method: 'POST',
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          role: memberRole,
          password,
        }),
      });
      showToast(`Added ${email} as ${ROLE_LABELS[memberRole]}`);
      setModalOpen(false);
      setFullName('');
      setEmail('');
      setPassword('');
      setMemberRole('staff');
      await loadTeamAndLogs();
    } catch (err) {
      showToast('Could not create user', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateUser = async (
    targetId: string,
    patch: { role?: AdminRole; isActive?: boolean }
  ) => {
    try {
      await adminFetch(`/api/admin/users/${encodeURIComponent(targetId)}`, token, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      showToast('Permissions updated');
      await loadTeamAndLogs();
    } catch (err) {
      showToast('Update failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDeleteUser = async (member: AdminTeamMember) => {
    try {
      await adminFetch(`/api/admin/users/${encodeURIComponent(member.id)}`, token, {
        method: 'DELETE',
      });
      showToast(`Removed ${member.email}`);
      await loadTeamAndLogs();
    } catch (err) {
      showToast('Could not remove user', err instanceof Error ? err.message : undefined);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E8DCC8] pb-5">
        <div>
          <p className="eyebrow text-[0.6rem] text-[#806747]">Role-Based Access &amp; Audit</p>
          <h2 className="mt-1 font-display text-3xl text-[#14120F]">
            Team Permissions &amp; Activity Logs
          </h2>
        </div>

        {isSuperAdmin && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="eyebrow inline-flex items-center gap-2 border border-[#14120F] bg-[#14120F] px-5 py-2.5 text-[0.6rem] text-[#F8F4EC] hover:bg-[#2B251F] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-[#C2A477]" />
            Add Team Member
          </button>
        )}
      </div>

      {/* Super Admin Team Directory */}
      {isSuperAdmin && (
        <section className="border border-[#E8DCC8] bg-white overflow-x-auto">
          <div className="flex items-center gap-2 border-b border-[#E8DCC8] bg-[#FAF7F2] px-4 py-3">
            <Shield className="h-4 w-4 text-[#806747]" />
            <p className="eyebrow text-[0.58rem] text-[#806747]">
              Authorized Maison Administrators ({users.length})
            </p>
          </div>
          {loading ? (
            <p className="py-8 text-center text-xs text-[#6E6254]">Loading team members…</p>
          ) : (
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E8DCC8] text-[0.56rem] uppercase tracking-[0.16em] text-[#806747]">
                  <th className="px-4 py-3 font-medium">Name &amp; Email</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">State</th>
                  <th className="px-4 py-3 font-medium">Last Sign-In</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE7D8]">
                {users.map((u) => {
                  const isSelf = u.id === currentUserId;
                  return (
                    <tr key={u.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#14120F]">
                          {u.fullName}{' '}
                          {isSelf && (
                            <span className="ml-1 text-[0.62rem] text-[#806747]">(You)</span>
                          )}
                        </p>
                        <p className="text-[0.65rem] text-[#594630]">{u.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={u.role}
                          disabled={isSelf}
                          onChange={(e) =>
                            void handleUpdateUser(u.id, { role: e.target.value as AdminRole })
                          }
                          aria-label={`Role for ${u.email}`}
                          className="border border-[#D4D0C8] bg-white px-2.5 py-1 text-xs outline-none disabled:opacity-60"
                        >
                          <option value="super_admin">Super Admin</option>
                          <option value="manager">Atelier Manager</option>
                          <option value="staff">Clienteling Staff</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() =>
                            void handleUpdateUser(u.id, { isActive: !u.isActive })
                          }
                          className={`border px-2.5 py-0.5 text-[0.58rem] uppercase tracking-[0.12em] disabled:opacity-60 cursor-pointer ${
                            u.isActive
                              ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                              : 'border-[#9E3B46] text-[#8A2331]'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Suspended'}
                        </button>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[#594630]">
                        {formatAdminDateTime(u.lastLoginAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteUser(u)}
                            aria-label={`Remove ${u.email}`}
                            className="border border-[#D4D0C8] p-1.5 text-[#8A2331] hover:border-[#8A2331] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      )}

      {/* Activity Audit Trail */}
      <section className="border border-[#E8DCC8] bg-white p-6">
        <p className="eyebrow text-[0.58rem] text-[#806747]">Security &amp; Change Audit</p>
        <h3 className="mt-1 font-display text-2xl text-[#14120F]">
          Recent Administrator Activity ({logs.length})
        </h3>
        <div className="mt-4 overflow-x-auto max-h-96 overflow-y-auto">
          {logs.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#6E6254]">No recorded audit events yet.</p>
          ) : (
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E8DCC8] text-[0.56rem] uppercase tracking-[0.16em] text-[#806747]">
                  <th className="py-2.5 pr-4 font-medium">Timestamp</th>
                  <th className="py-2.5 pr-4 font-medium">Administrator</th>
                  <th className="py-2.5 pr-4 font-medium">Action</th>
                  <th className="py-2.5 font-medium">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE7D8]">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 pr-4 tabular-nums text-[#6E6254]">
                      {formatAdminDateTime(log.created_at)}
                    </td>
                    <td className="py-2.5 pr-4 text-[#14120F]">
                      {log.actor_email}{' '}
                      <span className="text-[0.62rem] text-[#806747]">({log.actor_role})</span>
                    </td>
                    <td className="py-2.5 pr-4 uppercase text-[0.62rem] tracking-[0.1em] text-[#594630]">
                      {log.action.replace(/_/g, ' ')}
                    </td>
                    <td className="py-2.5 text-[#14120F]">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14120F]/65 p-4">
          <form
            onSubmit={(e) => void handleAddMember(e)}
            className="w-full max-w-md border border-[#C2A477] bg-[#F8F4EC] p-6 text-xs text-[#14120F]"
          >
            <div className="flex items-center justify-between border-b border-[#E8DCC8] pb-3">
              <h3 className="font-display text-2xl text-[#14120F]">Add Team Member</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="border border-[#D4D0C8] p-1.5 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Full Name *</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Work Email *</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Access Role *</span>
                <select
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value as AdminRole)}
                  className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
                >
                  <option value="staff">Staff (Orders, Inventory, Clients, Enquiries)</option>
                  <option value="manager">Manager (+ Products, Discounts, CMS, Reports)</option>
                  <option value="super_admin">Super Admin (Full System &amp; Team Control)</option>
                </select>
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">
                  Initial Password (min 8 chars) *
                </span>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
                />
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-[#E8DCC8] pt-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="eyebrow border border-[#D4D0C8] px-4 py-2 text-[0.58rem] text-[#594630] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="eyebrow border border-[#14120F] bg-[#14120F] px-5 py-2 text-[0.58rem] text-[#F8F4EC] cursor-pointer"
              >
                {saving ? 'Creating…' : 'Create Account'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
