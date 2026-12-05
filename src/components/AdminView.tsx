import React, { useState } from 'react';
import { CheckCircle2, Lock, Shield, Trash2, UserPlus } from 'lucide-react';
import {
  type ClaimRequest,
  type LostFoundItem,
  SCHEMA_LIMITS,
} from '../types/hub';

interface AdminViewProps {
  items: LostFoundItem[];
  allClaims: ClaimRequest[];
  onMarkReturnedClick: (item: LostFoundItem) => void;
  onDeleteItem: (item: LostFoundItem) => Promise<void>;
  onGrantAdmin: (targetUid: string, targetEmail: string) => Promise<void>;
}

export function AdminView({
  items,
  allClaims,
  onMarkReturnedClick,
  onDeleteItem,
  onGrantAdmin,
}: AdminViewProps) {
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'returned'>('all');
  const [adminUid, setAdminUid] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [granting, setGranting] = useState(false);
  const [grantError, setGrantError] = useState<string | null>(null);

  const visibleItems = items.filter((item) =>
    filterStatus === 'all' ? true : item.status === filterStatus
  );

  const handleGrantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGrantError(null);

    if (!SCHEMA_LIMITS.ID_PATTERN.test(adminUid.trim())) {
      setGrantError('Enter a valid Firebase User UID (alphanumeric, dashes, or underscores).');
      return;
    }
    if (!SCHEMA_LIMITS.EMAIL_PATTERN.test(adminEmail.trim())) {
      setGrantError('Enter a valid email address for the admin record.');
      return;
    }

    setGranting(true);
    try {
      await onGrantAdmin(adminUid.trim(), adminEmail.trim());
      setAdminUid('');
      setAdminEmail('');
    } catch (err) {
      setGrantError(err instanceof Error ? err.message : 'Unable to grant admin access.');
    } finally {
      setGranting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2 text-blue-600 text-xs font-semibold mb-1">
          <Shield className="w-4 h-4" />
          <span>Administrator Console</span>
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Manage Community Listings &amp; Claims
        </h1>
        <p className="text-sm text-slate-600">
          Moderate active reports, resolve returned items, audit private claims, and assign fellow
          school or colony moderators.
        </p>
      </div>

      {/* Listings Moderation Table */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-slate-900">
            All Listings (<span className="tabular-nums">{visibleItems.length}</span>)
          </h2>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {(['all', 'active', 'returned'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setFilterStatus(s)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize cursor-pointer ${
                  filterStatus === s
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Item</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Reporter</th>
                <th className="py-3 px-4 text-right">Claims</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {visibleItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No listings match the selected filter.
                  </td>
                </tr>
              ) : (
                visibleItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-medium text-slate-900">
                      <div>{item.name}</div>
                      <div className="text-xs text-slate-500">{item.category}</div>
                    </td>
                    <td className="py-3 px-4 capitalize text-xs font-semibold">
                      <span className={item.type === 'found' ? 'text-emerald-700' : 'text-blue-600'}>
                        {item.type}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{item.location}</td>
                    <td className="py-3 px-4 text-slate-600">
                      <div>{item.reporterName}</div>
                      <div className="text-xs text-slate-400">{item.reporterCommunity}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {item.claimCount}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold capitalize">
                      <span
                        className={
                          item.status === 'returned' ? 'text-emerald-700' : 'text-blue-600'
                        }
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {item.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => onMarkReturnedClick(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 rounded-md cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Return
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteItem(item)}
                          aria-label={`Delete ${item.name}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Private Claims Audit */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <Lock className="w-4 h-4 text-emerald-700" />
          <h2 className="font-display text-lg font-bold text-slate-900">
            Community Claims Oversight (<span className="tabular-nums">{allClaims.length}</span>)
          </h2>
        </div>

        {allClaims.length === 0 ? (
          <p className="text-sm text-slate-500">No private claims have been submitted yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {allClaims.map((claim) => (
              <div key={claim.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {claim.itemName}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      — claimed by {claim.claimantName}
                    </span>
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">{claim.verificationDetails}</p>
                  <p className="text-xs text-slate-400 mt-1 font-mono">
                    {claim.contactEmail} · {claim.contactPhone}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold capitalize shrink-0 ${
                    claim.status === 'approved'
                      ? 'text-emerald-700'
                      : claim.status === 'rejected'
                      ? 'text-red-600'
                      : 'text-amber-700'
                  }`}
                >
                  {claim.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Grant Admin Moderator Access */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 max-w-xl">
        <div className="flex items-center gap-2 mb-2">
          <UserPlus className="w-5 h-5 text-blue-600" />
          <h2 className="font-display text-lg font-bold text-slate-900">
            Assign Moderator / Admin
          </h2>
        </div>
        <p className="text-xs text-slate-600 mb-4 leading-relaxed">
          Grant admin listing-management privileges to a verified staff member or colony coordinator
          using their Firebase User UID (visible in their Profile dialog).
        </p>

        {grantError && (
          <div className="mb-3 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {grantError}
          </div>
        )}

        <form onSubmit={handleGrantSubmit} className="space-y-3">
          <div>
            <label htmlFor="admin-uid" className="block text-xs font-medium text-slate-700 mb-1">
              User UID
            </label>
            <input
              id="admin-uid"
              type="text"
              value={adminUid}
              onChange={(e) => setAdminUid(e.target.value)}
              placeholder="Paste user's UID"
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label htmlFor="admin-email" className="block text-xs font-medium text-slate-700 mb-1">
              User Email
            </label>
            <input
              id="admin-email"
              type="email"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              placeholder="moderator@school.edu"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            type="submit"
            disabled={granting}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {granting ? 'Granting Access...' : 'Grant Admin Access'}
          </button>
        </form>
      </section>
    </div>
  );
}
