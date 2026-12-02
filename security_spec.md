# SkillPath Firestore Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections belongs exclusively to `userId == request.auth.uid` with `request.auth.token.email_verified == true`.
2. Subcollection documents cannot be created or updated unless the parent `/users/{userId}` document exists (Master Gate).
3. `uid` / `ownerUid` and `createdAt` fields are immutable after creation.
4. All server timestamps (`createdAt`, `updatedAt`, `serverUpdatedAt`) must equal `request.time`.
5. No shadow/ghost keys are permitted (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update).
6. All IDs match `^[a-zA-Z0-9_\-]+$` with length <= 128, and all strings/lists have explicit size bounds.

## 2. Dirty Dozen Adversarial Payloads
1. **Unauthenticated read/write**: Request without `request.auth` -> `PERMISSION_DENIED`.
2. **Unverified email write**: `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
3. **Cross-user read/write**: User A attempting to read or write `/users/userB/notes/n1` -> `PERMISSION_DENIED`.
4. **UID spoofing on create**: Writing `ownerUid: "victimUid"` inside `/users/attackerUid/notes/n1` -> `PERMISSION_DENIED`.
5. **Shadow/Ghost field injection**: Adding `isAdmin: true` or `extraField: 1` on create or update -> `PERMISSION_DENIED`.
6. **Immutable field tampering**: Changing `ownerUid` or `createdAt` on update -> `PERMISSION_DENIED`.
7. **Timestamp spoofing**: Providing a client `Date` instead of `request.time` for `updatedAt` -> `PERMISSION_DENIED`.
8. **ID poisoning**: Using a 200-char or invalid-character document ID (`../etc/passwd`) -> `PERMISSION_DENIED`.
9. **Array overflow / type poisoning**: Setting `technologies` array size > 20 or non-string element -> `PERMISSION_DENIED`.
10. **Enum bypass**: Setting `status: "hacked"` on a project, certification, or internship -> `PERMISSION_DENIED`.
11. **Oversized payload**: Submitting a 50KB string for `title` or `personalNotes` -> `PERMISSION_DENIED`.
12. **Blanket list scraping**: Querying `/users` collection without matching `uid` -> `PERMISSION_DENIED`.
