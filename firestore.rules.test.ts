/**
 * Security Rules Verification Checklist for Pizza Simulator
 * Covers:
 * 1. Unauthenticated read/write denial on /users/{uid} and /users/{uid}/saves/{slotId}.
 * 2. Cross-user access denial (alice reading/writing bob's saves).
 * 3. Collection listing denial on /users.
 * 4. Strict slotId enumeration enforcement ('slot0' | 'slot1' | 'slot2' only).
 * 5. Schema validation (native map saveData, immutable ownerUid/uid/createdAt, request.time).
 */
export const SECURITY_RULES_CASES = [
  { name: 'deny unauthenticated reads on /users/{uid}', expected: 'DENY' },
  { name: 'deny cross-user reads/writes on /users/{otherUid}/saves/slot0', expected: 'DENY' },
  { name: 'deny listing /users collection', expected: 'DENY' },
  { name: 'deny invalid slotId like slot99', expected: 'DENY' },
  { name: 'allow owner create/update/read/delete on /users/{uid}/saves/slot0 with valid schema', expected: 'ALLOW' },
] as const;
