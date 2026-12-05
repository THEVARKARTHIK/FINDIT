import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import {
  type CommunityRole,
  type ProfileFormInput,
  SCHEMA_LIMITS,
  validateProfileInput,
} from '../types/hub';

interface AuthGateProps {
  mode: 'login' | 'onboarding';
  initialName?: string;
  userEmail?: string;
  onSaveProfile?: (input: ProfileFormInput) => Promise<void>;
  onSignOut?: () => Promise<void>;
}

const BANNER_SRC = '/src/assets/images/campus_hub_banner_1796463545236.jpg';

export function AuthGate({
  mode,
  initialName = '',
  userEmail = '',
  onSaveProfile,
  onSignOut,
}: AuthGateProps) {
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  // Onboarding form state
  const [displayName, setDisplayName] = useState(initialName);
  const [institution, setInstitution] = useState('');
  const [communityRole, setCommunityRole] = useState<CommunityRole>('student');
  const [memberCode, setMemberCode] = useState('');
  const [phone, setPhone] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [savingProfile, setSavingProfile] = useState(false);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message.replace('Firebase: ', '')
          : 'Unable to sign in with Google. Please try again.';
      setAuthError(message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveProfile) return;

    const input: ProfileFormInput = {
      displayName,
      institution,
      communityRole,
      memberCode,
      phone,
    };

    const errors = validateProfileInput(input);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSavingProfile(true);
    setAuthError(null);
    try {
      await onSaveProfile(input);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Failed to complete registration. Please try again.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  if (mode === 'onboarding') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Complete Registration</h1>
                <p className="text-xs text-slate-500">Signed in as {userEmail}</p>
              </div>
            </div>
            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 underline cursor-pointer whitespace-nowrap"
              >
                Switch account
              </button>
            )}
          </div>

          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            Set up your student or resident profile so neighbors and classmates know which school,
            college, or colony you belong to. Your phone number and email are never shown publicly.
          </p>

          {authError && (
            <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {authError}
            </div>
          )}

          <form onSubmit={handleOnboardingSubmit} className="space-y-4">
            <div>
              <label htmlFor="reg-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                value={displayName}
                maxLength={SCHEMA_LIMITS.DISPLAY_NAME_MAX}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Ananya Verma"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              {fieldErrors.displayName && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.displayName}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-inst" className="block text-sm font-medium text-slate-700 mb-1.5">
                School, College, or Residential Colony
              </label>
              <input
                id="reg-inst"
                type="text"
                value={institution}
                maxLength={SCHEMA_LIMITS.INSTITUTION_MAX}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="e.g. Oakridge College / Greenwood Colony"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              {fieldErrors.institution && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.institution}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Community Role
                </label>
                <select
                  value={communityRole}
                  onChange={(e) => setCommunityRole(e.target.value as CommunityRole)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="student">Student</option>
                  <option value="faculty">Faculty / Staff</option>
                  <option value="resident">Resident</option>
                </select>
              </div>

              <div>
                <label htmlFor="reg-code" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Student ID or Flat No. (Optional)
                </label>
                <input
                  id="reg-code"
                  type="text"
                  value={memberCode}
                  maxLength={SCHEMA_LIMITS.MEMBER_CODE_MAX}
                  onChange={(e) => setMemberCode(e.target.value)}
                  placeholder="e.g. CS-204 or B-302"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                {fieldErrors.memberCode && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.memberCode}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-sm font-medium text-slate-700 mb-1.5">
                Private Contact Number (Optional — Never Shown Publicly)
              </label>
              <input
                id="reg-phone"
                type="tel"
                value={phone}
                maxLength={SCHEMA_LIMITS.PHONE_MAX}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +91 98765 43210"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              {fieldErrors.phone && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.phone}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {savingProfile ? 'Saving Profile...' : 'Enter FindIt'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 flex items-center justify-between gap-8">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            FindIt
          </span>
          <span className="hidden sm:inline text-sm text-slate-500">
            Schools · Colleges · Residential Colonies
          </span>
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={authLoading}
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {authLoading ? 'Signing in...' : 'Student Sign In'}
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto w-full px-4 sm:px-8 py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-semibold text-emerald-700 mb-3">
              Verified Campus &amp; Neighbourhood Recovery
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-tight mb-4 [text-wrap:balance]">
              Reunite lost belongings with their rightful owners, safely.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed mb-8 max-w-xl">
              A central hub for students, faculty, and colony residents to report misplaced or found
              items, search active listings, and verify ownership privately without exposing phone
              numbers or email addresses.
            </p>

            {authError && (
              <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                {authError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 mb-10">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={authLoading}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-xl shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {authLoading ? 'Connecting...' : 'Sign In / Register with Google'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 border-t border-slate-200">
              <div>
                <div className="flex items-center gap-2 text-blue-600 font-semibold text-sm mb-1">
                  <Search className="w-4 h-4" />
                  <span>Quick Search</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Filter active Lost &amp; Found reports by category and location.
                </p>
              </div>
              <div>
                <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm mb-1">
                  <Lock className="w-4 h-4" />
                  <span>Private Claims</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Contact details stay hidden from public view and reach only the reporter.
                </p>
              </div>
              <div>
                <div className="flex items-center gap-2 text-blue-600 font-semibold text-sm mb-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Return Tracking</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Mark items returned and keep a transparent community recovery log.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="w-full rounded-2xl overflow-hidden border border-slate-200 bg-gradient-to-br from-blue-50 via-white to-emerald-50 flex flex-col">
              {!imgFailed ? (
                <img
                  src={BANNER_SRC}
                  alt="Bright campus courtyard and residential community pavilion"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-64 sm:h-80 lg:h-full object-cover"
                />
              ) : (
                <div className="w-full h-64 sm:h-80 lg:h-full flex flex-col items-center justify-center p-8 text-center">
                  <ShieldCheck className="w-12 h-12 text-blue-600 mb-3" />
                  <p className="font-display text-lg font-bold text-slate-900">
                    Trusted Community Recovery
                  </p>
                  <p className="text-sm text-slate-600 mt-1 max-w-xs">
                    Sign in to access live campus and neighbourhood Lost &amp; Found boards.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>FindIt — Built for Schools, Colleges &amp; Residential Colonies</span>
          <span>Private Claim Protection Enabled</span>
        </div>
      </footer>
    </div>
  );
}
