import React, { useState } from 'react';
import { Check, Copy, LogOut, User, X } from 'lucide-react';
import {
  type CommunityRole,
  type ProfileFormInput,
  SCHEMA_LIMITS,
  type UserProfile,
  validateProfileInput,
} from '../types/hub';

interface ProfileModalProps {
  isOpen: boolean;
  profile: UserProfile;
  userEmail: string;
  initialPhone: string;
  isAdmin: boolean;
  onClose: () => void;
  onSave: (input: ProfileFormInput) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function ProfileModal({
  isOpen,
  profile,
  userEmail,
  initialPhone,
  isAdmin,
  onClose,
  onSave,
  onSignOut,
}: ProfileModalProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [institution, setInstitution] = useState(profile.institution);
  const [communityRole, setCommunityRole] = useState<CommunityRole>(profile.communityRole);
  const [memberCode, setMemberCode] = useState(profile.memberCode);
  const [phone, setPhone] = useState(initialPhone);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);

  if (!isOpen) return null;

  const handleCopyUid = async () => {
    try {
      await navigator.clipboard.writeText(profile.uid);
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const input: ProfileFormInput = {
      displayName,
      institution,
      communityRole,
      memberCode,
      phone,
    };
    const validationErrors = validateProfileInput(input);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      await onSave(input);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 id="profile-modal-title" className="font-display text-lg font-bold text-slate-900">
                Account &amp; Profile
              </h2>
              <p className="text-xs text-slate-500">
                {userEmail} {isAdmin ? '· Admin' : ''}
              </p>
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

        <div className="mb-4 p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-slate-500">User ID</p>
            <p className="text-xs font-mono text-slate-700 truncate">{profile.uid}</p>
          </div>
          <button
            type="button"
            onClick={handleCopyUid}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100 shrink-0 cursor-pointer"
          >
            {copiedUid ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedUid ? 'Copied' : 'Copy'}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-slate-700 mb-1">
              Display Name
            </label>
            <input
              id="prof-name"
              type="text"
              value={displayName}
              maxLength={SCHEMA_LIMITS.DISPLAY_NAME_MAX}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {errors.displayName && <p className="mt-1 text-xs text-red-600">{errors.displayName}</p>}
          </div>

          <div>
            <label htmlFor="prof-inst" className="block text-xs font-medium text-slate-700 mb-1">
              School / College / Colony
            </label>
            <input
              id="prof-inst"
              type="text"
              value={institution}
              maxLength={SCHEMA_LIMITS.INSTITUTION_MAX}
              onChange={(e) => setInstitution(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {errors.institution && <p className="mt-1 text-xs text-red-600">{errors.institution}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
              <select
                value={communityRole}
                onChange={(e) => setCommunityRole(e.target.value as CommunityRole)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="student">Student</option>
                <option value="faculty">Faculty / Staff</option>
                <option value="resident">Resident</option>
              </select>
            </div>
            <div>
              <label htmlFor="prof-code" className="block text-xs font-medium text-slate-700 mb-1">
                Student / Flat ID
              </label>
              <input
                id="prof-code"
                type="text"
                value={memberCode}
                maxLength={SCHEMA_LIMITS.MEMBER_CODE_MAX}
                onChange={(e) => setMemberCode(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-phone" className="block text-xs font-medium text-slate-700 mb-1">
              Default Private Phone (Optional)
            </label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              maxLength={SCHEMA_LIMITS.PHONE_MAX}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
