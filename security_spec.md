# InfoVault Security Specification

## 1. Data Invariants
- `admins`: Only verified administrator (`karunyadevaranjani143@gmail.com` with `email_verified == true`) or existing roster admins can read or manage `/admins`.
- `app_releases`: Public visitors may only read/list records where `isPublished == true`. Only admins may create, replace, unpublish, or delete releases. Actual APK binaries never live inside Firestore documents.
- `download_statistics`: Public callers may only append a validated download event with bounded string lengths and server `request.time`. Reading or deleting download analytics requires `isAdmin()`.
- `reviews`: Public visitors may only read/list reviews where `status == 'approved'`. Public review submissions MUST enter with `status == 'pending'` and valid `rating` (1–5 integer), `userName` (2–80 chars), and `comment` (10–1200 chars). Only admins may approve, reject, edit, or delete reviews.
- `contact_messages`: Contains PII (`email`, `phone`, `message`). Public callers may only create valid messages with `isRead == false` and server `request.time`. Public read, list, update, and delete are strictly denied. Only admins may read, mark as read, annotate, or delete messages.
- `upcoming_updates`: Public visitors may only read/list visible roadmap items (`isVisible == true`). Only admins may create, edit, or delete roadmap cards. `features` list is bounded to 1–10 string items.
- `website_settings`: Only document ID `portal` is publicly readable (`get`); all writes require `isAdmin()`. External URLs must start with `https://` or be empty strings.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Fail)
1. **Self-Approved Review**: Create `/reviews/rev_bad1` with `status: "approved"` as anonymous user -> DENIED.
2. **Invalid Star Rating**: Create `/reviews/rev_bad2` with `rating: 99` or `rating: "5"` -> DENIED.
3. **Oversized Review Spam**: Create `/reviews/rev_bad3` with 50KB `comment` string -> DENIED.
4. **JavaScript Avatar Injection**: Create `/reviews/rev_bad4` with `profileImageUrl: "javascript:alert(1)"` -> DENIED.
5. **Public Read of Pending Review**: Query `/reviews` without `where("status", "==", "approved")` -> DENIED.
6. **Contact PII Scraping**: `get` or `list` `/contact_messages` as unauthenticated user -> DENIED.
7. **Forged Read Status on Contact**: Create `/contact_messages/msg_bad1` with `isRead: true` -> DENIED.
8. **Shadow Field Injection**: Create `/reviews/rev_bad5` with extra key `isVerified: true` -> DENIED.
9. **ID Poisoning**: Create `/reviews/` with 200-char ID or invalid chars (`../admin`) -> DENIED.
10. **Email Spoofing**: Call admin update with `email: "karunyadevaranjani143@gmail.com"` and `email_verified: false` -> DENIED.
11. **Client Timestamp Forgery**: Create `/reviews/rev_bad6` with backdated `createdAt` != `request.time` -> DENIED.
12. **Unpublished Release Leak**: Read `/app_releases/rel_draft` where `isPublished == false` as non-admin -> DENIED.
