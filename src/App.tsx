/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { Menu, PlusCircle, User as UserIcon, X } from 'lucide-react';
import { AdminView } from './components/AdminView';
import { AuthGate } from './components/AuthGate';
import { BrowseItemsView } from './components/BrowseItemsView';
import { ClaimModal } from './components/ClaimModal';
import { ClaimsAndAlertsView } from './components/ClaimsAndAlertsView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MarkReturnedModal } from './components/MarkReturnedModal';
import { ProfileModal } from './components/ProfileModal';
import { ReportItemView } from './components/ReportItemView';
import { ReturnedItemsView } from './components/ReturnedItemsView';
import { ToastBanner, type ToastMessage } from './components/ToastBanner';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  createItemListing,
  decideClaim,
  deleteItemListing,
  grantAdminAccess,
  markItemAsReturned,
  markNotificationRead,
  saveUserProfileAndContact,
  seedSampleCommunityItems,
  submitPrivateClaim,
} from './services/hubService';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  type ClaimItemInput,
  type ClaimRequest,
  type HubNotification,
  type ItemType,
  type LostFoundItem,
  type PrivateContactInfo,
  type ProfileFormInput,
  type ReportItemInput,
  type UserProfile,
} from './types/hub';

type ActiveTab = 'dashboard' | 'report' | 'browse' | 'returned' | 'claims' | 'admin';

function sortByCreatedDesc<T extends { createdAt?: { toMillis: () => number } }>(list: T[]): T[] {
  return [...list].sort((a, b) => {
    const tA = a.createdAt?.toMillis?.() ?? 0;
    const tB = b.createdAt?.toMillis?.() ?? 0;
    return tB - tA;
  });
}

function HubApp() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [privatePhone, setPrivatePhone] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [reportPresetType, setReportPresetType] = useState<ItemType>('lost');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [itemsLoading, setItemsLoading] = useState(true);
  const [incomingClaims, setIncomingClaims] = useState<ClaimRequest[]>([]);
  const [submittedClaims, setSubmittedClaims] = useState<ClaimRequest[]>([]);
  const [adminAllClaims, setAdminAllClaims] = useState<ClaimRequest[]>([]);
  const [notifications, setNotifications] = useState<HubNotification[]>([]);

  const [claimModalItem, setClaimModalItem] = useState<LostFoundItem | null>(null);
  const [returnModalItem, setReturnModalItem] = useState<LostFoundItem | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    const id = Date.now();
    setToast({ id, type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 5000);
  }, []);

  // 1. Auth & Profile Bootstrapping
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setPrivatePhone('');
        setIsAdmin(false);
        setItems([]);
        setIncomingClaims([]);
        setSubmittedClaims([]);
        setAdminAllClaims([]);
        setNotifications([]);
        setAuthReady(true);
        return;
      }

      setProfileLoading(true);
      try {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          setProfile(userSnap.data() as UserProfile);
        } else {
          setProfile(null);
        }

        const privSnap = await getDoc(doc(db, 'users_private', user.uid));
        if (privSnap.exists()) {
          const privData = privSnap.data() as PrivateContactInfo;
          setPrivatePhone(privData.phone ?? '');
        }

        const emailMatch =
          user.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;
        if (emailMatch) {
          setIsAdmin(true);
        } else {
          const adminSnap = await getDoc(doc(db, 'admins', user.uid));
          setIsAdmin(adminSnap.exists());
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
      } finally {
        setProfileLoading(false);
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  // 2. Live Firestore Subscriptions (strictly gated on authReady && uid && profile)
  const uid = firebaseUser?.uid ?? null;
  const hasRegisteredProfile = Boolean(profile);

  useEffect(() => {
    if (!authReady || !uid || !hasRegisteredProfile) return;

    setItemsLoading(true);
    const itemsQuery = query(
      collection(db, 'items'),
      where('status', 'in', ['active', 'returned']),
      limit(100)
    );
    const unsubItems = onSnapshot(
      itemsQuery,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<LostFoundItem, 'id'>),
        }));
        setItems(sortByCreatedDesc(list));
        setItemsLoading(false);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'items')
    );

    const incomingQuery = query(
      collection(db, 'claims'),
      where('reporterId', '==', uid),
      limit(50)
    );
    const unsubIncoming = onSnapshot(
      incomingQuery,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ClaimRequest, 'id'>),
        }));
        setIncomingClaims(sortByCreatedDesc(list));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'claims (incoming)')
    );

    const submittedQuery = query(
      collection(db, 'claims'),
      where('claimantId', '==', uid),
      limit(50)
    );
    const unsubSubmitted = onSnapshot(
      submittedQuery,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ClaimRequest, 'id'>),
        }));
        setSubmittedClaims(sortByCreatedDesc(list));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'claims (submitted)')
    );

    const notifQuery = query(
      collection(db, 'notifications'),
      where('recipientId', '==', uid),
      limit(50)
    );
    const unsubNotif = onSnapshot(
      notifQuery,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<HubNotification, 'id'>),
        }));
        setNotifications(sortByCreatedDesc(list));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'notifications')
    );

    let unsubAdminClaims = () => {};
    if (isAdmin) {
      const adminClaimsQuery = query(collection(db, 'claims'), limit(50));
      unsubAdminClaims = onSnapshot(
        adminClaimsQuery,
        (snapshot) => {
          const list = snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ClaimRequest, 'id'>),
          }));
          setAdminAllClaims(sortByCreatedDesc(list));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'claims (admin)')
      );
    }

    return () => {
      unsubItems();
      unsubIncoming();
      unsubSubmitted();
      unsubNotif();
      unsubAdminClaims();
    };
  }, [authReady, uid, hasRegisteredProfile, isAdmin]);

  const myClaimsByItemId = useMemo(() => {
    const map: Record<string, ClaimRequest> = {};
    for (const c of submittedClaims) {
      map[c.itemId] = c;
    }
    return map;
  }, [submittedClaims]);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  // Handlers
  const handleSaveProfile = async (input: ProfileFormInput) => {
    if (!firebaseUser) return;
    const isExisting = Boolean(profile);
    await saveUserProfileAndContact(
      firebaseUser.uid,
      firebaseUser.email ?? '',
      input,
      isExisting
    );
    const freshSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
    if (freshSnap.exists()) {
      setProfile(freshSnap.data() as UserProfile);
    }
    setPrivatePhone(input.phone.trim());
    showToast('success', isExisting ? 'Profile updated successfully.' : 'Registration complete!');
  };

  const handleSignOut = async () => {
    setProfileModalOpen(false);
    await signOut(auth);
  };

  const handleNavigate = (tab: ActiveTab, presetType?: ItemType) => {
    if (presetType) {
      setReportPresetType(presetType);
    }
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReportSubmit = async (input: ReportItemInput) => {
    if (!profile) return;
    try {
      await createItemListing(profile.uid, profile.displayName, profile.institution, input);
      showToast(
        'success',
        `${input.type === 'lost' ? 'Lost' : 'Found'} item "${input.name}" posted to the Hub.`
      );
      handleNavigate('browse');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to submit item report.');
    }
  };

  const handleClaimSubmit = async (item: LostFoundItem, input: ClaimItemInput) => {
    if (!profile) return;
    await submitPrivateClaim(item, profile.uid, input);
    showToast(
      'success',
      `Private claim sent to ${item.reporterName}. Your contact details remain hidden from public view.`
    );
  };

  const handleMarkReturnedConfirm = async (item: LostFoundItem, note: string) => {
    if (!profile) return;
    try {
      await markItemAsReturned(item.id, profile.uid, note);
      showToast('success', `"${item.name}" marked as returned and moved to the archive.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not update item status.');
    }
  };

  const handleDeleteItem = async (item: LostFoundItem) => {
    try {
      await deleteItemListing(item.id);
      showToast('success', `Removed "${item.name}" from listings.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not remove listing.');
    }
  };

  const handleDecideClaim = async (
    claim: ClaimRequest,
    decision: 'approved' | 'rejected',
    alsoMarkReturned: boolean
  ) => {
    if (!profile) return;
    try {
      await decideClaim(claim, profile.uid, profile.displayName, decision, alsoMarkReturned);
      showToast(
        'success',
        decision === 'approved'
          ? alsoMarkReturned
            ? `Claim approved and "${claim.itemName}" marked as returned.`
            : `Claim approved and ${claim.claimantName} notified.`
          : `Claim declined and ${claim.claimantName} notified.`
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to update claim status.');
    }
  };

  const handleMarkNotificationRead = async (notificationId: string) => {
    try {
      await markNotificationRead(notificationId);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update notification.');
    }
  };

  const handleGrantAdmin = async (targetUid: string, targetEmail: string) => {
    if (!profile) return;
    await grantAdminAccess(targetUid, targetEmail, profile.uid);
    showToast('success', `Admin access granted to ${targetEmail}.`);
  };

  const handleSeedSamples = async () => {
    if (!profile) return;
    try {
      await seedSampleCommunityItems(profile.uid, profile.displayName, profile.institution);
      showToast('success', 'Added 4 sample campus Lost & Found listings.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not seed sample items.');
    }
  };

  // Loading state while Auth initializes
  if (!authReady || profileLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600">Loading FindIt...</p>
        </div>
      </div>
    );
  }

  // Unauthenticated gate
  if (!firebaseUser) {
    return <AuthGate mode="login" />;
  }

  // First-time student/resident registration onboarding
  if (!profile) {
    return (
      <AuthGate
        mode="onboarding"
        initialName={firebaseUser.displayName ?? ''}
        userEmail={firebaseUser.email ?? ''}
        onSaveProfile={handleSaveProfile}
        onSignOut={handleSignOut}
      />
    );
  }

  const navItems: { id: ActiveTab; label: string; count?: number }[] = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'browse', label: 'Browse Items' },
    { id: 'returned', label: 'Returned' },
    { id: 'claims', label: 'Claims & Alerts', count: unreadNotificationsCount },
    ...(isAdmin ? [{ id: 'admin' as const, label: 'Admin' }] : []),
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navigation Bar — 3-Zone Contract */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Title */}
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            FindIt
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-6">
            {navItems.map((nav) => {
              const isActive = activeTab === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => handleNavigate(nav.id)}
                  className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 cursor-pointer ${
                    isActive
                      ? 'text-blue-600 border-blue-600 font-semibold'
                      : 'text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  {nav.label}
                  {nav.count && nav.count > 0 ? (
                    <span className="ml-1.5 font-mono text-xs font-bold text-blue-600 tabular-nums">
                      ({nav.count})
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary CTA + Compact Profile Menu Trigger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleNavigate('report', 'lost')}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Report Item
            </button>

            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              aria-label="Open Account Profile"
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <UserIcon className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle Menu"
              className="md:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
            {navItems.map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => handleNavigate(nav.id)}
                className={`w-full text-left px-3 py-2.5 text-sm font-medium rounded-lg flex items-center justify-between cursor-pointer ${
                  activeTab === nav.id
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>{nav.label}</span>
                {nav.count && nav.count > 0 ? (
                  <span className="font-mono text-xs font-bold text-blue-600 tabular-nums">
                    {nav.count}
                  </span>
                ) : null}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleNavigate('report', 'lost')}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              Report an Item
            </button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8">
        {activeTab === 'dashboard' && (
          <DashboardView
            profile={profile}
            items={items}
            myClaimsByItemId={myClaimsByItemId}
            isAdmin={isAdmin}
            loading={itemsLoading}
            unreadNotificationsCount={unreadNotificationsCount}
            onNavigate={handleNavigate}
            onClaimClick={(item) => setClaimModalItem(item)}
            onMarkReturnedClick={(item) => setReturnModalItem(item)}
            onDeleteClick={handleDeleteItem}
            onSeedSamples={handleSeedSamples}
          />
        )}

        {activeTab === 'report' && (
          <ReportItemView
            initialType={reportPresetType}
            onSubmit={handleReportSubmit}
            onCancel={() => handleNavigate('dashboard')}
          />
        )}

        {activeTab === 'browse' && (
          <BrowseItemsView
            items={items}
            currentUid={profile.uid}
            isAdmin={isAdmin}
            loading={itemsLoading}
            myClaimsByItemId={myClaimsByItemId}
            onClaimClick={(item) => setClaimModalItem(item)}
            onMarkReturnedClick={(item) => setReturnModalItem(item)}
            onDeleteClick={handleDeleteItem}
            onReportClick={() => handleNavigate('report', 'lost')}
          />
        )}

        {activeTab === 'returned' && (
          <ReturnedItemsView
            items={items}
            currentUid={profile.uid}
            isAdmin={isAdmin}
            loading={itemsLoading}
            onDeleteClick={handleDeleteItem}
          />
        )}

        {activeTab === 'claims' && (
          <ClaimsAndAlertsView
            incomingClaims={incomingClaims}
            submittedClaims={submittedClaims}
            notifications={notifications}
            onDecideClaim={handleDecideClaim}
            onMarkNotificationRead={handleMarkNotificationRead}
          />
        )}

        {activeTab === 'admin' && isAdmin && (
          <AdminView
            items={items}
            allClaims={adminAllClaims}
            onMarkReturnedClick={(item) => setReturnModalItem(item)}
            onDeleteItem={handleDeleteItem}
            onGrantAdmin={handleGrantAdmin}
          />
        )}
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>FindIt · {profile.institution}</span>
          <span>Phone numbers &amp; emails are never exposed publicly</span>
        </div>
      </footer>

      {/* Modals */}
      {claimModalItem && (
        <ClaimModal
          item={claimModalItem}
          defaultName={profile.displayName}
          defaultEmail={firebaseUser.email ?? ''}
          defaultPhone={privatePhone}
          onClose={() => setClaimModalItem(null)}
          onSubmit={handleClaimSubmit}
        />
      )}

      {returnModalItem && (
        <MarkReturnedModal
          item={returnModalItem}
          onClose={() => setReturnModalItem(null)}
          onConfirm={handleMarkReturnedConfirm}
        />
      )}

      {profileModalOpen && (
        <ProfileModal
          isOpen={profileModalOpen}
          profile={profile}
          userEmail={firebaseUser.email ?? ''}
          initialPhone={privatePhone}
          isAdmin={isAdmin}
          onClose={() => setProfileModalOpen(false)}
          onSave={handleSaveProfile}
          onSignOut={handleSignOut}
        />
      )}

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <HubApp />
    </ErrorBoundary>
  );
}
