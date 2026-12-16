# Security Specification — Shreif Elsaid Freelancing Course Booking Platform

## 1. Data Invariants
1. **PII Isolation**: Submitted `applications/{applicationId}` records contain applicant PII (`fullName`, `email`, `whatsapp`, `country`). Non-admin users MUST NEVER be able to `get`, `list`, `update`, or `delete` any application document.
2. **Public Application Submission Integrity**: Unauthenticated visitors may `create` an application document ONLY when all required fields are present, match exact types and length bounds, use valid enum values, have `status == 'new'` and `adminNotes == ''`, contain NO extra/ghost fields (`hasOnly`), and use server timestamps (`createdAt == request.time`, `updatedAt == request.time`).
3. **Admin RBAC & Verified Email**: Admin access requires `request.auth != null`, `request.auth.token.email_verified == true`, and either the bootstrapped instructor email (`shreif.said2016@gmail.com`) or an explicit `admins/{uid}` document.
4. **Site Content Integrity**: `site_content/main` is publicly readable via `get` (never `list`) so visitors see the latest edited course modules, payment instructions, and contact info, while only verified admins can `create` or `update` `site_content/main`.
5. **Path Variable & Payload Size Hardening**: Every document ID path variable is validated with `isValidId()`, and every string and array field has strict `.size()` bounds.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Ghost Field / Shadow Create**: Creating an application with an extra field `isVerified: true` or `role: "admin"`.
2. **Status Pre-Confirmation Spoof**: Creating an application with `status: "confirmed"` instead of `"new"`.
3. **Admin Notes Injection on Create**: Creating an application with non-empty `adminNotes: "Approved free"`.
4. **Timestamp Spoofing on Create**: Creating an application with a client-forged `createdAt` timestamp instead of `request.time`.
5. **Unauthenticated PII Read (`get`)**: An anonymous or non-admin user reading `/applications/{id}`.
6. **Unauthenticated PII Scrape (`list`)**: An anonymous or non-admin user listing `/applications`.
7. **Unverified Email Admin Spoof**: A signed-in user with `email: "shreif.said2016@gmail.com"` and `email_verified: false` attempting to list `/applications` or update `/site_content/main`.
8. **Resource Poisoning (Oversized String)**: Creating an application with a 10,000-character `fullName` or `email`, or a >128 char document ID.
9. **Array Overflow**: Creating an application with `preferredDays` containing 15 items (> 7).
10. **Invalid Enum Poisoning**: Creating an application with `paymentMethod: "crypto"` or `occupation: "hacker"`.
11. **Non-Admin Content Defacement**: A non-admin signed-in user attempting to update `/site_content/main`.
12. **Self-Assigned Admin Escalation**: A non-admin user attempting to write `/admins/{theirUid}` with `role: "admin"`.
