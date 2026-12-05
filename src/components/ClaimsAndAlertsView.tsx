import { useState } from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { ClaimRequest, HubNotification } from '../types/hub';

interface ClaimsAndAlertsViewProps {
  incomingClaims: ClaimRequest[];
  submittedClaims: ClaimRequest[];
  notifications: HubNotification[];
  onDecideClaim: (
    claim: ClaimRequest,
    decision: 'approved' | 'rejected',
    alsoMarkReturned: boolean
  ) => Promise<void>;
  onMarkNotificationRead: (notificationId: string) => Promise<void>;
}

export function ClaimsAndAlertsView({
  incomingClaims,
  submittedClaims,
  notifications,
  onDecideClaim,
  onMarkNotificationRead,
}: ClaimsAndAlertsViewProps) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleAction = async (
    claim: ClaimRequest,
    decision: 'approved' | 'rejected',
    alsoMarkReturned: boolean
  ) => {
    setBusyId(claim.id);
    try {
      await onDecideClaim(claim, decision, alsoMarkReturned);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Private Claims &amp; Notifications
        </h1>
        <p className="text-sm text-slate-600">
          Confidential claim details and contact numbers are visible only to the item reporter,
          claimant, and verified admins.
        </p>
      </div>

      {/* Notifications Inbox */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-blue-600" />
            <h2 className="font-display text-lg font-bold text-slate-900">Notifications</h2>
          </div>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {unreadCount} unread
          </span>
        </div>

        {notifications.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">
            No alerts yet. When someone submits a claim on your reported item or responds to your
            claim, you will see it here.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {notifications.map((notif) => (
              <div
                key={notif.id}
                className={`py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  notif.read ? 'opacity-75' : ''
                }`}
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`font-semibold ${
                        notif.read ? 'text-slate-500' : 'text-blue-600'
                      }`}
                    >
                      {notif.read ? 'Read' : 'New Alert'}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="text-slate-500">{notif.itemName}</span>
                    {notif.createdAt && (
                      <>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-mono tabular-nums text-slate-400">
                          {notif.createdAt.toDate().toISOString().slice(0, 10)}
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-sm text-slate-800">{notif.message}</p>
                </div>

                {!notif.read && (
                  <button
                    type="button"
                    onClick={() => onMarkNotificationRead(notif.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Mark as Read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Incoming Claims on Reporter's Items */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-700" />
          <h2 className="font-display text-lg font-bold text-slate-900">
            Incoming Claims on Your Reported Items ({incomingClaims.length})
          </h2>
        </div>

        {incomingClaims.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
            No one has submitted a claim on your reported items yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {incomingClaims.map((claim) => {
              const isBusy = busyId === claim.id;
              return (
                <div
                  key={claim.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div>
                        <p className="text-xs font-semibold text-blue-600">
                          {claim.itemType === 'found' ? 'Claiming Found Item' : 'Match on Lost Item'}
                        </p>
                        <h3 className="font-display text-base font-bold text-slate-900">
                          {claim.itemName}
                        </h3>
                      </div>
                      <span
                        className={`text-xs font-semibold capitalize ${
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

                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 mb-3">
                      <p className="text-xs font-semibold text-slate-700 mb-1">
                        Verification Proof from {claim.claimantName}:
                      </p>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {claim.verificationDetails}
                      </p>
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-center gap-2">
                        <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span className="font-medium text-emerald-800">
                          Private Contact Info (Reporter-Only View)
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{claim.contactEmail}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-mono tabular-nums">{claim.contactPhone}</span>
                      </div>
                    </div>
                  </div>

                  {claim.status === 'pending' && (
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAction(claim, 'approved', true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {isBusy ? 'Processing...' : 'Approve & Mark Returned'}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAction(claim, 'approved', false)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                      >
                        Approve Only
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAction(claim, 'rejected', false)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 disabled:opacity-60 rounded-lg transition-colors ml-auto cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Claimant's Submitted Claims */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Claims You Submitted ({submittedClaims.length})
        </h2>

        {submittedClaims.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
            You have not submitted any ownership claims yet. Click &ldquo;This is Mine&rdquo; on any
            matching listing to send a private claim.
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {submittedClaims.map((claim) => (
              <div
                key={claim.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">{claim.itemName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {claim.createdAt ? claim.createdAt.toDate().toISOString().slice(0, 10) : ''}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 line-clamp-2">{claim.verificationDetails}</p>
                </div>

                <span
                  className={`text-xs font-semibold capitalize whitespace-nowrap shrink-0 ${
                    claim.status === 'approved'
                      ? 'text-emerald-700'
                      : claim.status === 'rejected'
                      ? 'text-red-600'
                      : 'text-blue-600'
                  }`}
                >
                  Status: {claim.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
