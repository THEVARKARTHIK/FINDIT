import { useState } from 'react';
import {
  Archive,
  ArrowRight,
  CheckCircle2,
  PackageSearch,
  PlusCircle,
  Search,
  Sparkles,
} from 'lucide-react';
import type { ClaimRequest, LostFoundItem, UserProfile } from '../types/hub';
import { ItemCard } from './ItemCard';

interface DashboardViewProps {
  profile: UserProfile;
  items: LostFoundItem[];
  myClaimsByItemId: Record<string, ClaimRequest>;
  isAdmin: boolean;
  loading: boolean;
  unreadNotificationsCount: number;
  onNavigate: (
    tab: 'dashboard' | 'report' | 'browse' | 'returned' | 'claims' | 'admin',
    presetReportType?: 'lost' | 'found'
  ) => void;
  onClaimClick: (item: LostFoundItem) => void;
  onMarkReturnedClick: (item: LostFoundItem) => void;
  onDeleteClick: (item: LostFoundItem) => void;
  onSeedSamples: () => Promise<void>;
}

const BANNER_SRC = '/src/assets/images/campus_hub_banner_1796463545236.jpg';

export function DashboardView({
  profile,
  items,
  myClaimsByItemId,
  isAdmin,
  loading,
  unreadNotificationsCount,
  onNavigate,
  onClaimClick,
  onMarkReturnedClick,
  onDeleteClick,
  onSeedSamples,
}: DashboardViewProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const activeLostCount = items.filter((i) => i.status === 'active' && i.type === 'lost').length;
  const activeFoundCount = items.filter((i) => i.status === 'active' && i.type === 'found').length;
  const returnedCount = items.filter((i) => i.status === 'returned').length;
  const recentActiveItems = items.filter((i) => i.status === 'active').slice(0, 4);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedSamples();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Welcome Hero Section */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          <p className="text-xs font-semibold text-blue-600 mb-2">
            {profile.institution} · {profile.communityRole === 'faculty' ? 'Faculty / Staff' : profile.communityRole === 'resident' ? 'Resident' : 'Student'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-3 [text-wrap:balance]">
            Welcome back, {profile.displayName}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-6 max-w-xl">
            Check the latest Lost &amp; Found reports across your campus or colony, file a new
            report in seconds, or review private ownership claims safely.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('report', 'lost')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              Report Lost Item
            </button>
            <button
              type="button"
              onClick={() => onNavigate('report', 'found')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-emerald-900 bg-emerald-100 hover:bg-emerald-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              Report Found Item
            </button>
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              Browse Listings
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-gradient-to-br from-blue-50 via-white to-emerald-50 min-h-[200px]">
          {!imgFailed ? (
            <img
              src={BANNER_SRC}
              alt="Campus courtyard and residential pavilion"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-56 lg:h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
              <PackageSearch className="w-10 h-10 text-blue-600 mb-2" />
              <p className="text-sm font-semibold text-slate-800">Community Recovery Board</p>
            </div>
          )}
        </div>
      </section>

      {/* Unread Claims Alert Strip (only shown when real unread notifications exist) */}
      {unreadNotificationsCount > 0 && (
        <section className="bg-blue-50 border border-blue-200 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-blue-950 font-medium">
            You have{' '}
            <span className="font-mono font-bold tabular-nums">{unreadNotificationsCount}</span>{' '}
            unread {unreadNotificationsCount === 1 ? 'notification' : 'notifications'} regarding
            item claims.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('claims')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Review Claims &amp; Alerts
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {/* KPI Summary Metrics Strip */}
      <section aria-label="Hub Statistics" className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1">Total Lost Items</p>
            <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
              {loading ? '—' : activeLostCount}
            </p>
            <p className="text-xs text-blue-600 font-medium mt-1">Active searches</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <PackageSearch className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1">Total Found Items</p>
            <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
              {loading ? '—' : activeFoundCount}
            </p>
            <p className="text-xs text-emerald-700 font-medium mt-1">Waiting to be claimed</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Search className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1">Total Returned Items</p>
            <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
              {loading ? '—' : returnedCount}
            </p>
            <p className="text-xs text-emerald-700 font-medium mt-1">Successfully reunited</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-100/80 text-emerald-800 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </section>

      {/* Recent Active Listings */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Recent Active Listings
            </h2>
            <p className="text-sm text-slate-500">
              Latest misplaced and found belongings reported by your community.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('returned')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap cursor-pointer"
            >
              <Archive className="w-4 h-4" />
              Returned Archive
            </button>
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap cursor-pointer"
            >
              View All Active
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[1, 2, 3, 4].map((skeleton) => (
              <div
                key={skeleton}
                className="h-52 bg-white border border-slate-200 rounded-xl p-5 animate-pulse"
              >
                <div className="h-4 bg-slate-200 rounded w-1/3 mb-3" />
                <div className="h-5 bg-slate-200 rounded w-2/3 mb-4" />
                <div className="h-3 bg-slate-100 rounded w-full mb-2" />
                <div className="h-3 bg-slate-100 rounded w-4/5" />
              </div>
            ))}
          </div>
        ) : recentActiveItems.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
            <PackageSearch className="w-10 h-10 text-blue-600 mx-auto mb-3" />
            <h3 className="font-display text-lg font-bold text-slate-900 mb-1">
              No active items reported yet
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto mb-5">
              Start by reporting a lost or found item, or populate four sample campus listings to
              explore how browsing and private claiming work.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('report', 'found')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                Report First Item
              </button>
              <button
                type="button"
                onClick={handleSeed}
                disabled={seeding}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-emerald-900 bg-emerald-100 hover:bg-emerald-200 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                {seeding ? 'Adding Samples...' : 'Add Sample Campus Items'}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {recentActiveItems.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                currentUid={profile.uid}
                isAdmin={isAdmin}
                existingUserClaim={myClaimsByItemId[item.id]}
                onClaimClick={onClaimClick}
                onMarkReturnedClick={onMarkReturnedClick}
                onDeleteClick={onDeleteClick}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
