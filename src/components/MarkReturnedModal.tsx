import React, { useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { type LostFoundItem, SCHEMA_LIMITS } from '../types/hub';

interface MarkReturnedModalProps {
  item: LostFoundItem | null;
  onClose: () => void;
  onConfirm: (item: LostFoundItem, resolutionNote: string) => Promise<void>;
}

export function MarkReturnedModal({ item, onClose, onConfirm }: MarkReturnedModalProps) {
  const [resolutionNote, setResolutionNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!item) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onConfirm(item, resolutionNote.trim());
      setResolutionNote('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="return-modal-title"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h2 id="return-modal-title" className="font-display text-lg font-bold text-slate-900">
                Mark Item as Returned
              </h2>
              <p className="text-xs text-slate-500">{item.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-slate-600 mb-4 leading-relaxed">
          Marking this item as returned will remove it from active listings and store it permanently
          in the Returned Archive.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="return-note" className="block text-sm font-medium text-slate-700 mb-1">
              Return Note (Optional, No Phone/Email)
            </label>
            <input
              id="return-note"
              type="text"
              value={resolutionNote}
              maxLength={SCHEMA_LIMITS.RESOLUTION_NOTE_MAX}
              onChange={(e) => setResolutionNote(e.target.value)}
              placeholder="e.g. Handed over at the Library front desk."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? 'Updating...' : 'Confirm Returned'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
