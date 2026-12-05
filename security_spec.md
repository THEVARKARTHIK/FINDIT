# Security Specification — Lost & Found Hub

## 1. Data Invariants
1. **No Public PII Exposure**: `/items` and `/users` never store email addresses or phone numbers. Private contact details (`contactEmail`, `contactPhone`) exist solely inside `/claims/{claimId}` and `/users_private/{userId}`, readable only by the owner/claimant, the associated item reporter, or a verified Admin.
2. **Identity Integrity**: Every created `UserProfile`, `PrivateContactInfo`, `LostFoundItem`, `ClaimRequest`, and `Notification` must bind its owner/author/claimant/sender UID strictly to `request.auth.uid`, and require `request.auth.token.email_verified == true`.
3. **Immutable Ownership & Timestamps**: `uid`, `reporterId`, `claimantId`, `senderId`, `itemId`, `registeredAt`, and `createdAt` cannot be modified after creation. All `createdAt` / `updatedAt` timestamps must match `request.time`.
4. **Terminal State Locking**: Once an item reaches `status == 'returned'`, non-admin users cannot revert or mutate it. Once a claim reaches `approved` or `rejected`, only an Admin can alter it.
5. **Relational Atomicity**: Incrementing `claimCount` on `/items/{itemId}` is only permitted when atomically paired (`existsAfter`) with creating `/claims/{itemId}_{uid}` and `/notifications/claim_{itemId}_{uid}`.
6. **Admin RBAC Isolation**: `communityRole` (`student`, `faculty`, `resident`) is strictly display metadata. Admin privileges derive exclusively from verified email `thevarkarthik07@gmail.com` or existence of `/admins/$(request.auth.uid)`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Item Create**: Creating `/items/item1` with `{ ..., isVerifiedAdmin: true }` -> DENIED (`hasOnly` check rejects unknown keys).
2. **Reporter Spoofing on Item Create**: Creating `/items/item1` with `reporterId: "victim_uid"` while authenticated as `"attacker_uid"` -> DENIED (`incoming().reporterId == request.auth.uid`).
3. **PII Leak via Item Update**: Updating `/items/item1` to add `phone: "555-0100"` -> DENIED (`affectedKeys().hasOnly(...)` + `isValidItem()`).
4. **ID Poisoning**: Creating `/items/bad$id!!` or 1.5KB document ID -> DENIED (`isValidId(itemId)`).
5. **Client Timestamp Forgery**: Creating `/items/item1` with `createdAt: "2020-01-01T00:00:00Z"` -> DENIED (`incoming().createdAt == request.time`).
6. **Unauthorized Mark-as-Returned**: Non-reporter student updating another student's item to `status: 'returned'` -> DENIED (`existing().reporterId == request.auth.uid || isAdmin()`).
7. **Post-Return Mutation (Terminal State Bypass)**: Original reporter attempting to reopen a `returned` item back to `active` -> DENIED (`existing().status == 'active' || isAdmin()`).
8. **Claim PII Scraping (`list` / `get`)**: Third-party student calling `get(/claims/item1_bob)` or `list(/claims)` -> DENIED (`claimantId == uid || reporterId == uid || isAdmin()`).
9. **Orphaned Claim Creation**: Creating a claim referencing a non-existent `itemId` or an already `returned` item -> DENIED (`exists(...)` and `get(...).data.status == 'active'`).
10. **Fake Claim Count Inflation**: Updating `/items/item1` `claimCount` without creating a matching `/claims/{itemId}_{uid}` and `/notifications/claim_{itemId}_{uid}` in the same atomic batch -> DENIED (`existsAfter(...)`).
11. **Privilege Escalation on Profile**: User writing `/admins/$(uid)` or adding `isAdmin: true` to `/users/$(uid)` -> DENIED (`isAdmin()` required for `/admins`, `hasOnly` blocks unknown fields on `/users`).
12. **Unverified Email Spoofing**: Account with `email: "thevarkarthik07@gmail.com"` and `email_verified: false` attempting admin actions -> DENIED (`request.auth.token.email_verified == true`).
