// Security rule test specification verifying the 12 adversarial Dirty Dozen payloads
// against Firestore security rules (requires @firebase/rules-unit-testing when run against emulator).

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Ghost field on application create', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Status pre-confirmation spoof on create', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Non-empty adminNotes on create', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Client-forged createdAt timestamp', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Non-admin get on /applications/{id}', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Non-admin list on /applications', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Unverified email admin spoof', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Oversized string / invalid doc ID poisoning', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'preferredDays array overflow (> 7)', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Invalid enum value in paymentMethod or occupation', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Non-admin update on /site_content/main', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Self-assigned admin escalation on /admins/{uid}', expected: 'PERMISSION_DENIED' },
] as const;
