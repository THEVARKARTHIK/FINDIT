import { useMemo, useState } from 'react';
import { Archive, CheckCircle2, Search } from 'lucide-react';
import type { LostFoundItem } from '../types/hub';
import { ItemCard } from './ItemCard';

interface ReturnedItemsViewProps {
  items: LostFoundItem[];
  currentUid: string;
  isAdmin: boolean;
  loading: boolean;
  onDeleteClick: (item: LostFoundItem) => void;
}

export function ReturnedItemsView({
  items,
  currentUid,
  isAdmin,
  loading,
  onDeleteClick,
}: ReturnedItemsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const returnedItems = useMemo(() => {
    const base = items.filter((item) => item.status === 'returned');
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Returned Items Archive
          </h1>
          <p className="text-sm text-slate-600">
            Permanent record of{' '}
            <span className="font-mono font-semibold tabular-nums text-emerald-700">
              {returnedItems.length}
            </span>{' '}
            {returnedItems.length === 1 ? 'item' : 'items'} safely returned and removed from active
            listings.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search returned archive..."
            aria-label="Search returned items"
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-52 bg-white border border-slate-200 rounded-xl p-5 animate-pulse" />
          ))}
        </div>
      ) : returnedItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-3">
            <Archive className="w-6 h-6" />
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900 mb-1">
            No returned items recorded yet
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Once an active item is reunited with its owner and marked as returned, it is moved here
            automatically.
          </p>
        </div>
      ) : (
        <>
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              Returned items are archived for community transparency and hidden from active Browse
              results.
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {returnedItems.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                currentUid={currentUid}
                isAdmin={isAdmin}
                onDeleteClick={isAdmin ? onDeleteClick : undefined}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
