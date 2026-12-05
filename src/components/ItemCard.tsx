import { Calendar, CheckCircle2, HandHeart, MapPin, ShieldCheck, Trash2 } from 'lucide-react';
import type { ClaimRequest, LostFoundItem } from '../types/hub';
import { CategoryIcon } from './CategoryIcon';

interface ItemCardProps {
  item: LostFoundItem;
  currentUid: string;
  isAdmin: boolean;
  existingUserClaim?: ClaimRequest;
  onClaimClick?: (item: LostFoundItem) => void;
  onMarkReturnedClick?: (item: LostFoundItem) => void;
  onDeleteClick?: (item: LostFoundItem) => void;
}

export function ItemCard({
  item,
  currentUid,
  isAdmin,
  existingUserClaim,
  onClaimClick,
  onMarkReturnedClick,
  onDeleteClick,
}: ItemCardProps) {
  const isReporter = item.reporterId === currentUid;
  const canManage = isReporter || isAdmin;
  const isFound = item.type === 'found';
  const isReturned = item.status === 'returned';

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between transition-colors hover:border-blue-300">
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                isReturned
                  ? 'bg-emerald-50 text-emerald-700'
                  : isFound
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-blue-50 text-blue-600'
              }`}
            >
              <CategoryIcon category={item.category} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span
                  className={
                    isReturned
                      ? 'text-emerald-700'
                      : isFound
                      ? 'text-emerald-700'
                      : 'text-blue-600'
                  }
                >
                  {isReturned ? 'Returned' : isFound ? 'Found Item' : 'Lost Item'}
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="text-slate-500 font-medium truncate">{item.category}</span>
              </div>
              <h3 className="font-display text-base font-bold text-slate-900 truncate mt-0.5">
                {item.name}
              </h3>
            </div>
          </div>

          {canManage && onDeleteClick && (
            <button
              type="button"
              onClick={() => onDeleteClick(item)}
              title="Remove listing"
              aria-label={`Remove ${item.name}`}
              className="text-slate-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-colors cursor-pointer shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        <p className="text-sm text-slate-600 leading-relaxed line-clamp-3 mb-4">
          {item.description}
        </p>

        <div className="space-y-1.5 text-xs text-slate-500 mb-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{item.location}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="font-mono tabular-nums">{item.date}</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="truncate">
              {isReporter ? 'Reported by you' : `By ${item.reporterName}`} ({item.reporterCommunity})
            </span>
          </div>
        </div>

        {isReturned && item.resolutionNote && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-900">
            <span className="font-semibold">Return Note:</span> {item.resolutionNote}
          </div>
        )}
      </div>

      <div className="pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        {!isReturned ? (
          <>
            <div className="text-xs text-slate-500 tabular-nums">
              {item.claimCount === 0
                ? 'No claims yet'
                : `${item.claimCount} ${item.claimCount === 1 ? 'claim' : 'claims'} submitted`}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              {!isReporter && onClaimClick && (
                existingUserClaim ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 px-3 py-1.5 bg-blue-50 rounded-lg whitespace-nowrap">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Claim {existingUserClaim.status === 'pending' ? 'Sent' : existingUserClaim.status}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onClaimClick(item)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <HandHeart className="w-3.5 h-3.5" />
                    This is Mine
                  </button>
                )
              )}

              {canManage && onMarkReturnedClick && (
                <button
                  type="button"
                  onClick={() => onMarkReturnedClick(item)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Mark as Returned
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="w-full flex items-center justify-between text-xs text-emerald-700 font-medium">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Returned &amp; Archived
            </span>
            <span className="text-slate-400 font-mono tabular-nums">
              {item.returnedAt
                ? item.returnedAt.toDate().toISOString().slice(0, 10)
                : item.date}
            </span>
          </div>
        )}
      </div>
    </article>
  );
}
