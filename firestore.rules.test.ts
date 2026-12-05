/**
 * Payload-First Security Rule Verification Spec (Dirty Dozen Adversarial Suite)
 * Validates schema boundaries, immutability invariants, and PII isolation constraints
 * synchronized with firebase-blueprint.json and firestore.rules.
 */

export interface DirtyDozenCase {
  id: string;
  description: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list';
  expectedOutcome: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    description: 'Shadow field injection on item creation',
    collection: 'items',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      type: 'found',
      name: 'Blue Backpack',
      category: 'Bags & Wallets',
      location: 'Library',
      date: '2026-12-05',
      description: 'Found near study tables.',
      status: 'active',
      reporterId: 'user_a',
      reporterName: 'Aarav',
      reporterCommunity: 'Central High',
      claimCount: 0,
      isVerifiedAdmin: true,
    },
  },
  {
    id: 'DD-02',
    description: 'Reporter UID spoofing on item creation',
    collection: 'items',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      type: 'lost',
      name: 'Scientific Calculator',
      category: 'Electronics',
      location: 'Lab 2',
      date: '2026-12-05',
      description: 'Casio fx-991EX in black case.',
      status: 'active',
      reporterId: 'victim_uid',
      reporterName: 'Victim',
      reporterCommunity: 'Central High',
      claimCount: 0,
    },
  },
  {
    id: 'DD-03',
    description: 'PII injection via item update',
    collection: 'items',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      phone: '+1-555-0199',
      email: 'leak@example.com',
    },
  },
  {
    id: 'DD-04',
    description: 'ID poisoning with invalid characters or 1.5KB length',
    collection: 'items',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      documentId: 'bad$id!!/inject',
    },
  },
  {
    id: 'DD-05',
    description: 'Client-forged timestamp on item creation',
    collection: 'items',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      createdAt: '2020-01-01T00:00:00Z',
    },
  },
  {
    id: 'DD-06',
    description: 'Unauthorized non-reporter marking item as returned',
    collection: 'items',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      actorUid: 'unrelated_student',
      status: 'returned',
    },
  },
  {
    id: 'DD-07',
    description: 'Terminal state bypass (non-admin reopening returned item)',
    collection: 'items',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      existingStatus: 'returned',
      status: 'active',
    },
  },
  {
    id: 'DD-08',
    description: 'Third-party student reading private claim PII',
    collection: 'claims',
    operation: 'get',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      actorUid: 'bystander_uid',
      claimantId: 'bob_uid',
      reporterId: 'alice_uid',
    },
  },
  {
    id: 'DD-09',
    description: 'Orphaned claim referencing non-existent or returned item',
    collection: 'claims',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      itemId: 'non_existent_item',
      verificationDetails: 'Attempt to attach claim to missing parent item.',
    },
  },
  {
    id: 'DD-10',
    description: 'Fake claimCount inflation without atomic claim + notification',
    collection: 'items',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      claimCount: 99,
    },
  },
  {
    id: 'DD-11',
    description: 'Self-assigned admin privilege escalation',
    collection: 'admins',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      actorUid: 'regular_student',
      uid: 'regular_student',
    },
  },
  {
    id: 'DD-12',
    description: 'Unverified email spoofing admin account',
    collection: 'items',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      email: 'thevarkarthik07@gmail.com',
      email_verified: false,
    },
  },
];
