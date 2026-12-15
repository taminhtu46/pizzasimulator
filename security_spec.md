# Firestore Security Specification — Pizza Simulator

## 1. Authentication & Identity Boundary
- All Firestore reads and writes require an authenticated Firebase Auth user (`request.auth != null`) with a verified email (`request.auth.token.email_verified == true`).
- Unauthenticated users (`null` auth) are denied across every path (`/{document=**}`).

## 2. Collection Rules & Authorization
### `/users/{userId}`
- **Read (`get`)**: Owner only (`request.auth.uid == userId`).
- **List (`list`)**: Denied (`false`) so users cannot enumerate other accounts.
- **Create**: Owner only; enforces exact fields (`uid`, `email`, `displayName`, optional `photoURL`, `createdAt`, `updatedAt`), `uid == userId`, string length limits, and `createdAt == request.time && updatedAt == request.time`.
- **Update**: Owner only; enforces schema validity, immutable `uid` and `createdAt`, and `updatedAt == request.time`.
- **Delete**: Denied (`false`).

### `/users/{userId}/saves/{slotId}`
- **Read (`get`, `list`)**: Owner only (`request.auth.uid == userId`).
- **Create / Update**: Owner only; `slotId` must be one of `slot0`, `slot1`, `slot2`; `ownerUid == userId` (and immutable on update); `saveData` stored as a native Firestore map (`is map`, bounded key count `<= 64`); numeric bounds enforced on `day`, `chapter`, and `gold`; `updatedAt == request.time`.
- **Delete**: Owner only (`request.auth.uid == userId`).
