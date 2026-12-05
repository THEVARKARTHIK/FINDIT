import React, { useState } from 'react';
import { Lock, Send, X } from 'lucide-react';
import {
  type ClaimItemInput,
  type LostFoundItem,
  SCHEMA_LIMITS,
  validateClaimInput,
} from '../types/hub';

interface ClaimModalProps {
  item: LostFoundItem | null;
  defaultName: string;
  defaultEmail: string;
  defaultPhone: string;
  onClose: () => void;
  onSubmit: (item: LostFoundItem, input: ClaimItemInput) => Promise<void>;
}

export function ClaimModal({
  item,
  defaultName,
  defaultEmail,
  defaultPhone,
  onClose,
  onSubmit,
}: ClaimModalProps) {
  const [claimantName, setClaimantName] = useState(defaultName);
  const [contactEmail, setContactEmail] = useState(defaultEmail);
  const [contactPhone, setContactPhone] = useState(defaultPhone);
  const [verificationDetails, setVerificationDetails] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  if (!item) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const input: ClaimItemInput = {
      claimantName,
      contactEmail,
      contactPhone,
      verificationDetails,
    };

    const validationErrors = validateClaimInput(input);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setSubmitting(true);
    try {
      await onSubmit(item, input);
      onClose();
    } catch (err) {
      if (err instanceof Error && err.message === 'ALREADY_CLAIMED') {
        setSubmitError('You have already submitted a private claim for this item.');
      } else {
        setSubmitError(
          err instanceof Error ? err.message : 'Could not submit your claim. Please try again.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="claim-modal-title"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <p className="text-xs font-semibold text-blue-600 mb-1">Private Ownership Claim</p>
            <h2 id="claim-modal-title" className="font-display text-xl font-bold text-slate-900">
              This is Mine: {item.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-950 leading-relaxed">
          <Lock className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <span>
            <strong>Privacy Protected:</strong> Your phone number and email address are never shown
            publicly. Only <strong>{item.reporterName}</strong> (the original reporter) and verified
            administrators can view this claim.
          </span>
        </div>

        {submitError && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="claim-name" className="block text-sm font-medium text-slate-700 mb-1">
              Your Full Name
            </label>
            <input
              id="claim-name"
              type="text"
              value={claimantName}
              maxLength={SCHEMA_LIMITS.DISPLAY_NAME_MAX}
              onChange={(e) => setClaimantName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {errors.claimantName && (
              <p className="mt-1 text-xs text-red-600">{errors.claimantName}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="claim-email" className="block text-sm font-medium text-slate-700 mb-1">
                Private Email
              </label>
              <input
                id="claim-email"
                type="email"
                value={contactEmail}
                maxLength={SCHEMA_LIMITS.EMAIL_MAX}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {errors.contactEmail && (
                <p className="mt-1 text-xs text-red-600">{errors.contactEmail}</p>
              )}
            </div>

            <div>
              <label htmlFor="claim-phone" className="block text-sm font-medium text-slate-700 mb-1">
                Private Phone Number
              </label>
              <input
                id="claim-phone"
                type="tel"
                value={contactPhone}
                maxLength={SCHEMA_LIMITS.PHONE_MAX}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {errors.contactPhone && (
                <p className="mt-1 text-xs text-red-600">{errors.contactPhone}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="claim-proof" className="block text-sm font-medium text-slate-700 mb-1">
              Proof of Ownership / Identifying Details
            </label>
            <textarea
              id="claim-proof"
              rows={4}
              value={verificationDetails}
              maxLength={SCHEMA_LIMITS.VERIFICATION_MAX}
              onChange={(e) => setVerificationDetails(e.target.value)}
              placeholder="Describe unique marks, stickers, serial numbers, wallpaper, contents inside, or exact time you lost/found it..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex justify-between items-center mt-1">
              {errors.verificationDetails ? (
                <p className="text-xs text-red-600">{errors.verificationDetails}</p>
              ) : (
                <span className="text-xs text-slate-400">Minimum 10 characters</span>
              )}
              <span className="text-xs text-slate-400 tabular-nums">
                {verificationDetails.length}/{SCHEMA_LIMITS.VERIFICATION_MAX}
              </span>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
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
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Sending Claim...' : 'Submit Private Claim'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
