# Nano Mech Security Spec

## 1. Data Invariants
- `/users/{userId}` stores private user preferences and PII (`email`). Only the owning authenticated user (`request.auth.uid == userId`) can read or write it.
- `/users/{userId}/chats/{chatId}` belongs exclusively to `userId`. `ownerId` must equal `userId` and `request.auth.uid` and is immutable.
- `/users/{userId}/chats/{chatId}/messages/{messageId}` requires the parent chat document to exist and belong to `request.auth.uid` (Master Gate). `ownerId` and `chatId` are immutable.
- `/users/{userId}/memories/{memoryId}` belongs exclusively to `userId`. `tags` is strictly bounded to `<= 10` items and `importance` is between `1` and `5`.
- Anonymous / ephemeral device tasks are strictly local-only and never stored in Firestore.

## 2. The Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/users/alice`
2. Authenticated user `bob` reading `/users/alice` (PII isolation)
3. Authenticated user `bob` listing `/users/alice/chats`
4. Creating a chat with spoofed `ownerId: "alice"` as `bob`
5. Creating a chat with an extra shadow field `isAdmin: true`
6. Updating a chat's immutable `ownerId` or `createdAt`
7. Creating a chat with client-forged `createdAt` != `request.time`
8. Creating a chat with unverified email (`email_verified: false`)
9. Creating a message under a non-existent `chatId` (orphan record)
10. Creating a message with `content.size() > 60000` (payload bomb)
11. Creating a memory with `tags.size() > 10` (unbounded array)
12. Creating a document with poisoned ID `a`.repeat(200) or invalid characters (`../bad`)
