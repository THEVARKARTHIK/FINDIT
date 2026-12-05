import { useMemo, useState } from 'react';
import { PackageSearch, PlusCircle, Search, X } from 'lucide-react';
import {
  type ClaimRequest,
  ITEM_CATEGORIES,
  type ItemCategory,
  type LostFoundItem,
} from '../types/hub';
import { ItemCard } from './ItemCard';

interface BrowseItemsViewProps {
  items: LostFoundItem[];
  currentUid: string;
  isAdmin: boolean;
  loading: boolean;
  myClaimsByItemId: Record<string, ClaimRequest>;
  onClaimClick: (item: LostFoundItem) => void;
  onMarkReturnedClick: (item: LostFoundItem) => void;
  onDeleteClick: (item: LostFoundItem) => void;
  onReportClick: () => void;
}

export function BrowseItemsView({
  items,
  currentUid,
  isAdmin,
  loading,
  myClaimsByItemId,
  onClaimClick,
  onMarkReturnedClick,
  onDeleteClick,
  onReportClick,
}: BrowseItemsViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | 'lost' | 'found'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ItemCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const activeItems = useMemo(
    () => items.filter((item) => item.status === 'active'),
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeItems.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (q) {
        const matches =
          item.name.toLowerCase().includes(q) ||
          item.location.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [activeItems, typeFilter, categoryFilter, searchQuery]);

  const resetFilters = () => {
    setTypeFilter('all');
    setCategoryFilter('all');
    setSearchQuery('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Browse Active Items</h1>
          <p className="text-sm text-slate-600">
            Showing{' '}
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              {filteredItems.length}
            </span>{' '}
            of{' '}
            <span className="font-mono tabular-nums">{activeItems.length}</span> active listings.
          </p>
        </div>

        <button
          type="button"
          onClick={onReportClick}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          Report an Item
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search items by name, location, or keyword..."
            aria-label="Search items by name"
            className="w-full pl-10 pr-9 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Segmented Lost / Found Filter */}
        <div
          role="group"
          aria-label="Filter by Lost or Found"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0"
        >
          {(['all', 'lost', 'found'] as const).map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setTypeFilter(val)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                typeFilter === val
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {val === 'all' ? 'All Active' : val === 'lost' ? 'Lost' : 'Found'}
            </button>
          ))}
        </div>

        {/* Category Filter */}
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'all' | ItemCategory)}
          className="px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 shrink-0"
        >
          <option value="all">All Categories</option>
          {ITEM_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-56 bg-white border border-slate-200 rounded-xl p-5 animate-pulse">
              <div className="h-4 bg-slate-200 rounded w-1/3 mb-3" />
              <div className="h-5 bg-slate-200 rounded w-2/3 mb-4" />
              <div className="h-3 bg-slate-100 rounded w-full mb-2" />
              <div className="h-3 bg-slate-100 rounded w-4/5" />
            </div>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <PackageSearch className="w-10 h-10 text-blue-600 mx-auto mb-3" />
          <h2 className="font-display text-lg font-bold text-slate-900 mb-1">
            No matching active items
          </h2>
          <p className="text-sm text-slate-600 mb-5 max-w-md mx-auto">
            {activeItems.length === 0
              ? 'There are currently no active lost or found listings.'
              : 'Try clearing your search keyword or switching category filters.'}
          </p>
          {activeItems.length > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 text-sm font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              currentUid={currentUid}
              isAdmin={isAdmin}
              existingUserClaim={myClaimsByItemId[item.id]}
              onClaimClick={onClaimClick}
              onMarkReturnedClick={onMarkReturnedClick}
              onDeleteClick={onDeleteClick}
            />
          ))}
        </div>
      )}
    </div>
  );
}
