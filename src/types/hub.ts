import type { Timestamp } from 'firebase/firestore';

export type ItemType = 'lost' | 'found';
export type ItemStatus = 'active' | 'returned';
export type ClaimStatus = 'pending' | 'approved' | 'rejected';
export type CommunityRole = 'student' | 'faculty' | 'resident';
export type NotificationType = 'new_claim' | 'claim_approved' | 'claim_rejected' | 'item_returned';

export const ITEM_CATEGORIES = [
  'Electronics',
  'ID Cards & Keys',
  'Books & Stationery',
  'Bags & Wallets',
  'Accessories & Clothing',
  'Sports & Lab Gear',
  'Other',
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

/**
 * Validation boundaries synchronized verbatim with firebase-blueprint.json and firestore.rules
 */
export const SCHEMA_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  EMAIL_PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PHONE_PATTERN: /^[+]?[\d\s\-()]{5,30}$/,
  DISPLAY_NAME_MIN: 2,
  DISPLAY_NAME_MAX: 80,
  INSTITUTION_MIN: 2,
  INSTITUTION_MAX: 100,
  MEMBER_CODE_MAX: 40,
  EMAIL_MIN: 5,
  EMAIL_MAX: 120,
  PHONE_MIN: 5,
  PHONE_MAX: 30,
  ITEM_NAME_MIN: 2,
  ITEM_NAME_MAX: 100,
  LOCATION_MIN: 2,
  LOCATION_MAX: 120,
  DESCRIPTION_MIN: 5,
  DESCRIPTION_MAX: 600,
  VERIFICATION_MIN: 10,
  VERIFICATION_MAX: 600,
  RESOLUTION_NOTE_MAX: 240,
  NOTIFICATION_MESSAGE_MAX: 240,
} as const;

export const BOOTSTRAPPED_ADMIN_EMAIL = 'thevarkarthik07@gmail.com';

export interface UserProfile {
  uid: string;
  displayName: string;
  institution: string;
  communityRole: CommunityRole;
  memberCode: string;
  registeredAt: Timestamp;
  updatedAt: Timestamp;
}

export interface PrivateContactInfo {
  uid: string;
  email: string;
  phone: string;
  updatedAt: Timestamp;
}

export interface AdminRecord {
  uid: string;
  email: string;
  grantedBy: string;
  grantedAt: Timestamp;
}

export interface LostFoundItem {
  id: string;
  type: ItemType;
  name: string;
  category: ItemCategory;
  location: string;
  date: string;
  description: string;
  status: ItemStatus;
  reporterId: string;
  reporterName: string;
  reporterCommunity: string;
  claimCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  returnedAt?: Timestamp;
  returnedBy?: string;
  resolutionNote?: string;
}

export interface ClaimRequest {
  id: string;
  itemId: string;
  itemName: string;
  itemType: ItemType;
  reporterId: string;
  claimantId: string;
  claimantName: string;
  contactEmail: string;
  contactPhone: string;
  verificationDetails: string;
  status: ClaimStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface HubNotification {
  id: string;
  recipientId: string;
  senderId: string;
  senderName: string;
  itemId: string;
  itemName: string;
  claimId: string;
  type: NotificationType;
  message: string;
  read: boolean;
  createdAt: Timestamp;
}

export interface ReportItemInput {
  type: ItemType;
  name: string;
  category: ItemCategory;
  location: string;
  date: string;
  description: string;
}

export interface ClaimItemInput {
  claimantName: string;
  contactEmail: string;
  contactPhone: string;
  verificationDetails: string;
}

export interface ProfileFormInput {
  displayName: string;
  institution: string;
  communityRole: CommunityRole;
  memberCode: string;
  phone: string;
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLength);
}

export function validateReportItemInput(input: ReportItemInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = sanitizeText(input.name, SCHEMA_LIMITS.ITEM_NAME_MAX);
  const location = sanitizeText(input.location, SCHEMA_LIMITS.LOCATION_MAX);
  const description = input.description.trim();

  if (input.type !== 'lost' && input.type !== 'found') {
    errors.type = 'Please select whether the item is Lost or Found.';
  }
  if (name.length < SCHEMA_LIMITS.ITEM_NAME_MIN) {
    errors.name = `Item name must be at least ${SCHEMA_LIMITS.ITEM_NAME_MIN} characters.`;
  }
  if (!ITEM_CATEGORIES.includes(input.category)) {
    errors.category = 'Please choose a valid item category.';
  }
  if (location.length < SCHEMA_LIMITS.LOCATION_MIN) {
    errors.location = `Location must be at least ${SCHEMA_LIMITS.LOCATION_MIN} characters.`;
  }
  if (!SCHEMA_LIMITS.DATE_PATTERN.test(input.date)) {
    errors.date = 'Please pick a valid date (YYYY-MM-DD).';
  }
  if (description.length < SCHEMA_LIMITS.DESCRIPTION_MIN) {
    errors.description = `Short description must be at least ${SCHEMA_LIMITS.DESCRIPTION_MIN} characters.`;
  } else if (description.length > SCHEMA_LIMITS.DESCRIPTION_MAX) {
    errors.description = `Description cannot exceed ${SCHEMA_LIMITS.DESCRIPTION_MAX} characters.`;
  }

  return errors;
}

export function validateClaimInput(input: ClaimItemInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const claimantName = sanitizeText(input.claimantName, SCHEMA_LIMITS.DISPLAY_NAME_MAX);
  const contactEmail = input.contactEmail.trim();
  const contactPhone = input.contactPhone.trim();
  const verificationDetails = input.verificationDetails.trim();

  if (claimantName.length < SCHEMA_LIMITS.DISPLAY_NAME_MIN) {
    errors.claimantName = `Your name must be at least ${SCHEMA_LIMITS.DISPLAY_NAME_MIN} characters.`;
  }
  if (!SCHEMA_LIMITS.EMAIL_PATTERN.test(contactEmail) || contactEmail.length > SCHEMA_LIMITS.EMAIL_MAX) {
    errors.contactEmail = 'Please enter a valid private email address.';
  }
  if (!SCHEMA_LIMITS.PHONE_PATTERN.test(contactPhone) || contactPhone.length > SCHEMA_LIMITS.PHONE_MAX) {
    errors.contactPhone = 'Please enter a valid phone number (5–30 characters).';
  }
  if (verificationDetails.length < SCHEMA_LIMITS.VERIFICATION_MIN) {
    errors.verificationDetails = `Please provide at least ${SCHEMA_LIMITS.VERIFICATION_MIN} characters describing unique marks, contents, or proof.`;
  } else if (verificationDetails.length > SCHEMA_LIMITS.VERIFICATION_MAX) {
    errors.verificationDetails = `Verification details cannot exceed ${SCHEMA_LIMITS.VERIFICATION_MAX} characters.`;
  }

  return errors;
}

export function validateProfileInput(input: ProfileFormInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const displayName = sanitizeText(input.displayName, SCHEMA_LIMITS.DISPLAY_NAME_MAX);
  const institution = sanitizeText(input.institution, SCHEMA_LIMITS.INSTITUTION_MAX);
  const memberCode = sanitizeText(input.memberCode, SCHEMA_LIMITS.MEMBER_CODE_MAX);
  const phone = input.phone.trim();

  if (displayName.length < SCHEMA_LIMITS.DISPLAY_NAME_MIN) {
    errors.displayName = `Full name must be at least ${SCHEMA_LIMITS.DISPLAY_NAME_MIN} characters.`;
  }
  if (institution.length < SCHEMA_LIMITS.INSTITUTION_MIN) {
    errors.institution = `School, college, or colony name must be at least ${SCHEMA_LIMITS.INSTITUTION_MIN} characters.`;
  }
  if (memberCode.length > SCHEMA_LIMITS.MEMBER_CODE_MAX) {
    errors.memberCode = `ID or flat code cannot exceed ${SCHEMA_LIMITS.MEMBER_CODE_MAX} characters.`;
  }
  if (phone.length > 0 && !SCHEMA_LIMITS.PHONE_PATTERN.test(phone)) {
    errors.phone = 'Enter a valid phone number or leave blank.';
  }

  return errors;
}
