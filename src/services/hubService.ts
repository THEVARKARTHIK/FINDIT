import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  type ClaimItemInput,
  type ClaimRequest,
  type LostFoundItem,
  type ProfileFormInput,
  type ReportItemInput,
  SCHEMA_LIMITS,
  sanitizeText,
} from '../types/hub';

export async function saveUserProfileAndContact(
  uid: string,
  email: string,
  input: ProfileFormInput,
  isExistingProfile: boolean
): Promise<void> {
  const userPath = `users/${uid}`;
  const privatePath = `users_private/${uid}`;
  try {
    const publicPayload = {
      displayName: sanitizeText(input.displayName, SCHEMA_LIMITS.DISPLAY_NAME_MAX),
      institution: sanitizeText(input.institution, SCHEMA_LIMITS.INSTITUTION_MAX),
      communityRole: input.communityRole,
      memberCode: sanitizeText(input.memberCode, SCHEMA_LIMITS.MEMBER_CODE_MAX),
      updatedAt: serverTimestamp(),
    };

    const privatePayload = {
      email: email.trim().slice(0, SCHEMA_LIMITS.EMAIL_MAX),
      phone: input.phone.trim().slice(0, SCHEMA_LIMITS.PHONE_MAX),
      updatedAt: serverTimestamp(),
    };

    if (isExistingProfile) {
      await updateDoc(doc(db, 'users', uid), publicPayload);
    } else {
      await setDoc(doc(db, 'users', uid), {
        uid,
        ...publicPayload,
        registeredAt: serverTimestamp(),
      });
    }

    const existingPrivate = await getDoc(doc(db, 'users_private', uid));
    if (existingPrivate.exists()) {
      await updateDoc(doc(db, 'users_private', uid), privatePayload);
    } else {
      await setDoc(doc(db, 'users_private', uid), {
        uid,
        ...privatePayload,
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isExistingProfile ? OperationType.UPDATE : OperationType.CREATE,
      `${userPath} | ${privatePath}`
    );
  }
}

export async function createItemListing(
  uid: string,
  reporterName: string,
  reporterCommunity: string,
  input: ReportItemInput
): Promise<string> {
  const path = 'items';
  try {
    const docRef = await addDoc(collection(db, 'items'), {
      type: input.type,
      name: sanitizeText(input.name, SCHEMA_LIMITS.ITEM_NAME_MAX),
      category: input.category,
      location: sanitizeText(input.location, SCHEMA_LIMITS.LOCATION_MAX),
      date: input.date,
      description: input.description.trim().slice(0, SCHEMA_LIMITS.DESCRIPTION_MAX),
      status: 'active',
      reporterId: uid,
      reporterName: sanitizeText(reporterName, SCHEMA_LIMITS.DISPLAY_NAME_MAX),
      reporterCommunity: sanitizeText(reporterCommunity, SCHEMA_LIMITS.INSTITUTION_MAX),
      claimCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitPrivateClaim(
  item: LostFoundItem,
  claimantId: string,
  input: ClaimItemInput
): Promise<void> {
  const claimId = `${item.id}_${claimantId}`;
  const notifId = `claim_${item.id}_${claimantId}`;
  const claimPath = `claims/${claimId}`;

  try {
    const existingClaim = await getDoc(doc(db, 'claims', claimId));
    if (existingClaim.exists()) {
      throw new Error('ALREADY_CLAIMED');
    }

    const cleanName = sanitizeText(input.claimantName, SCHEMA_LIMITS.DISPLAY_NAME_MAX);
    const cleanEmail = input.contactEmail.trim().slice(0, SCHEMA_LIMITS.EMAIL_MAX);
    const cleanPhone = input.contactPhone.trim().slice(0, SCHEMA_LIMITS.PHONE_MAX);
    const cleanDetails = input.verificationDetails.trim().slice(0, SCHEMA_LIMITS.VERIFICATION_MAX);

    const batch = writeBatch(db);

    batch.set(doc(db, 'claims', claimId), {
      itemId: item.id,
      itemName: sanitizeText(item.name, SCHEMA_LIMITS.ITEM_NAME_MAX),
      itemType: item.type,
      reporterId: item.reporterId,
      claimantId,
      claimantName: cleanName,
      contactEmail: cleanEmail,
      contactPhone: cleanPhone,
      verificationDetails: cleanDetails,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'notifications', notifId), {
      recipientId: item.reporterId,
      senderId: claimantId,
      senderName: cleanName,
      itemId: item.id,
      itemName: sanitizeText(item.name, SCHEMA_LIMITS.ITEM_NAME_MAX),
      claimId,
      type: 'new_claim',
      message: sanitizeText(
        `${cleanName} submitted a private claim for "${item.name}". Review verification details in Claims.`,
        SCHEMA_LIMITS.NOTIFICATION_MESSAGE_MAX
      ),
      read: false,
      createdAt: serverTimestamp(),
    });

    batch.update(doc(db, 'items', item.id), {
      claimCount: increment(1),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    if (error instanceof Error && error.message === 'ALREADY_CLAIMED') {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, claimPath);
  }
}

export async function markItemAsReturned(
  itemId: string,
  actorUid: string,
  resolutionNote: string
): Promise<void> {
  const path = `items/${itemId}`;
  try {
    await updateDoc(doc(db, 'items', itemId), {
      status: 'returned',
      returnedAt: serverTimestamp(),
      returnedBy: actorUid,
      resolutionNote: sanitizeText(
        resolutionNote || 'Returned safely to the rightful owner.',
        SCHEMA_LIMITS.RESOLUTION_NOTE_MAX
      ),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function decideClaim(
  claim: ClaimRequest,
  actorUid: string,
  actorName: string,
  decision: 'approved' | 'rejected',
  alsoMarkReturned: boolean
): Promise<void> {
  const path = `claims/${claim.id}`;
  try {
    const batch = writeBatch(db);

    batch.update(doc(db, 'claims', claim.id), {
      status: decision,
      updatedAt: serverTimestamp(),
    });

    const notifId = `decision_${claim.id}_${Date.now()}`;
    const msg =
      decision === 'approved'
        ? `${actorName} approved your claim for "${claim.itemName}".`
        : `${actorName} declined your claim for "${claim.itemName}".`;

    batch.set(doc(db, 'notifications', notifId), {
      recipientId: claim.claimantId,
      senderId: actorUid,
      senderName: sanitizeText(actorName, SCHEMA_LIMITS.DISPLAY_NAME_MAX),
      itemId: claim.itemId,
      itemName: sanitizeText(claim.itemName, SCHEMA_LIMITS.ITEM_NAME_MAX),
      claimId: claim.id,
      type: decision === 'approved' ? 'claim_approved' : 'claim_rejected',
      message: sanitizeText(msg, SCHEMA_LIMITS.NOTIFICATION_MESSAGE_MAX),
      read: false,
      createdAt: serverTimestamp(),
    });

    if (decision === 'approved' && alsoMarkReturned) {
      batch.update(doc(db, 'items', claim.itemId), {
        status: 'returned',
        returnedAt: serverTimestamp(),
        returnedBy: actorUid,
        resolutionNote: sanitizeText(
          `Claim verified and returned to ${claim.claimantName}.`,
          SCHEMA_LIMITS.RESOLUTION_NOTE_MAX
        ),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), {
      read: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteItemListing(itemId: string): Promise<void> {
  const path = `items/${itemId}`;
  try {
    await deleteDoc(doc(db, 'items', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function grantAdminAccess(
  targetUid: string,
  targetEmail: string,
  granterUid: string
): Promise<void> {
  const path = `admins/${targetUid}`;
  try {
    await setDoc(doc(db, 'admins', targetUid), {
      uid: targetUid.trim(),
      email: targetEmail.trim().slice(0, SCHEMA_LIMITS.EMAIL_MAX),
      grantedBy: granterUid,
      grantedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function seedSampleCommunityItems(
  uid: string,
  reporterName: string,
  reporterCommunity: string
): Promise<void> {
  const path = 'items';
  const today = new Date().toISOString().slice(0, 10);
  const samples: ReportItemInput[] = [
    {
      type: 'found',
      name: 'Silver Casio Scientific Calculator',
      category: 'Electronics',
      location: 'Main Block Room 204',
      date: today,
      description: 'Left on the second-row desk after the morning mathematics exam. Protective slide cover has a small initials sticker inside.',
    },
    {
      type: 'lost',
      name: 'Navy Canvas Backpack with Physics Notes',
      category: 'Bags & Wallets',
      location: 'Central Library Reading Hall',
      date: today,
      description: 'Navy blue two-compartment backpack containing a spiral physics lab notebook and a stainless steel water bottle in the side pocket.',
    },
    {
      type: 'found',
      name: 'Residential Gate Keyring & RFID Tag',
      category: 'ID Cards & Keys',
      location: 'Colony East Park Bench',
      date: today,
      description: 'Set of three brass house keys with a green RFID access fob found near the jogging track bench around 7:30 AM.',
    },
    {
      type: 'lost',
      name: 'Wireless Earbuds Charging Case',
      category: 'Electronics',
      location: 'Student Cafeteria Patio',
      date: today,
      description: 'Matte white charging case dropped near the juice counter tables. Has a faint scratch along the back hinge.',
    },
  ];

  try {
    const batch = writeBatch(db);
    for (const item of samples) {
      const ref = doc(collection(db, 'items'));
      batch.set(ref, {
        type: item.type,
        name: item.name,
        category: item.category,
        location: item.location,
        date: item.date,
        description: item.description,
        status: 'active',
        reporterId: uid,
        reporterName: sanitizeText(reporterName, SCHEMA_LIMITS.DISPLAY_NAME_MAX),
        reporterCommunity: sanitizeText(reporterCommunity, SCHEMA_LIMITS.INSTITUTION_MAX),
        claimCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
