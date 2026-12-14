# Security Specification — Britos Barbearia Cash Flow Control

## 1. Data Invariants

1. **Identity Isolation**: Every `cashflow_entries` document MUST have `ownerId == request.auth.uid` on creation, and `ownerId` is immutable on update. Only the owning verified user or the bootstrapped/registered administrator can read, list, update, or delete a cash flow entry.
2. **Verified Email Gate**: Unauthenticated clients and users with `email_verified != true` cannot read or write any cash flow or admin records.
3. **Strict Schema & No Shadow Fields**: Creation requires exact required keys (`hasAll`) and forbids extra fields (`hasOnly`). Updates restrict `affectedKeys().hasOnly(...)` and re-run `isValidCashFlowEntry(incoming())`.
4. **Monetary & Date Integrity**: `amountCents` MUST be an integer strictly between `1` and `100000000`. `entryDate` MUST match `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`.
5. **Temporal Integrity**: `createdAt` MUST equal `request.time` on creation and remain immutable on update. `updatedAt` MUST equal `request.time` on creation and update.
6. **Privilege Escalation Prevention**: Users cannot write to `/admins/{adminId}` to grant themselves admin roles; only verified existing/bootstrapped admins may read or manage `/admins`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)

1. **Unauthenticated Create**: Create `/cashflow_entries/e1` with `request.auth == null`.
2. **Unverified Email Create**: Create `/cashflow_entries/e2` with `email_verified: false`.
3. **Identity Spoofing**: Create `/cashflow_entries/e3` with `ownerId: "another_uid"`.
4. **Shadow Field Injection**: Create `/cashflow_entries/e4` with extra field `isAdmin: true`.
5. **Negative / Zero Amount**: Create `/cashflow_entries/e5` with `amountCents: -500` or `0`.
6. **Oversized String / DoW**: Create `/cashflow_entries/e6` with 5000-character `description` or invalid 500-char `entryId`.
7. **Invalid Enum**: Create `/cashflow_entries/e7` with `type: "transferencia"` or `paymentMethod: "Cripto"`.
8. **Fake Timestamp**: Create `/cashflow_entries/e8` with client-provided `createdAt` not matching `request.time`.
9. **Owner Hijack on Update**: Update `/cashflow_entries/e1` changing `ownerId` or `createdAt`.
10. **Cross-User Read / List**: Read or list `/cashflow_entries` owned by another user without admin privilege.
11. **Self-Assigned Admin**: Create `/admins/{uid}` by a non-admin authenticated user.
12. **Type Poisoning on Update**: Update `amountCents` to string `"5000"` bypassing numeric type constraint.
