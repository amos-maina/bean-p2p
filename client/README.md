# Beam Wallet – Free P2P Wallet (PWA)

Beam is a progressive web app that lets users transfer value instantly between devices with **no per-transaction fee**, and bridge funds in/out via mobile money rails like **M‑Pesa** and **Airtel Money**.

## Tech stack

- **Framework**: React + Vite + TypeScript
- **Styling**: Tailwind CSS
- **Icons**: lucide-react
- **PWA**: `vite-plugin-pwa`

## Getting started

1. Install dependencies (requires Node.js and a package manager like npm, pnpm, or yarn):

   ```bash
   cd p2p-wallet-pwa
   npm install
   ```

2. Run the dev server:

   ```bash
   npm run dev
   ```

3. Open the URL it prints (usually `http://localhost:5173`) in a mobile-sized viewport or your phone.

## How we can enable secure and free transfers

### 1. Off-chain ledger with cryptographic accounts

- **User identity**: each user has a key pair (public/private) derived from a secure seed stored in:
  - device secure storage (e.g. WebCrypto + OS keystore, passphrase-protected), or
  - a hardware-backed enclave when available.
- **Ledger model**:
  - Maintain an **off-chain ledger** (backend database or distributed system) that records:
    - balances per public key
    - signed transfer events between accounts.
  - Every transfer is a **signed message**:
    - `from`, `to`, `amount`, `timestamp`, `nonce`
    - plus a digital signature by the sender.

This makes transfers:

- **Secure**: server only executes transfers if signatures are valid.
- **Cheap**: we avoid on-chain or operator fees for each peer-to-peer move.

### 2. Why transfers can be free

- The operator funds one or more **treasury accounts** on top of existing rails (M‑Pesa, Airtel Money, bank).
- Inside Beam:
  - Moving balance between two users is just updating the internal ledger.
  - There is **zero marginal cost** for another row in the database.
- You only pay external fees when:
  - onboarding money (user cashes in from M‑Pesa/Airtel)
  - offboarding money (user cashes out).

You can:

- **subsidize** those on/off-ramp fees
- **amortize** them by batching settlements
- or **pass them through** at cost while keeping P2P transfers free.

### 3. Security model

- **Transport security**: HTTPS/TLS for all communication.
- **End-to-end authorization**:
  - Sensitive operations (send, change PIN, link phone) require:
    - local device biometrics or PIN
    - re-derivation/unlocking of the private key.
- **Device binding & sessions**:
  - Each login issues a short-lived token, bound to device metadata.
  - Suspicious logins (new device, location change) require extra verification (OTP/SMS, email, or M‑Pesa STK push confirmation).
- **Recovery**:
  - Users can back up a recovery phrase or link their account to:
    - phone number
    - email
    - an external identity provider.
  - Recovery triggers a **key rotation** and revokes old sessions.

## How to receive and send funds via M‑Pesa or Airtel Money

> Implementation details depend on your country, aggregator, and regulatory requirements, but the patterns are similar.

### 1. Integration patterns

You typically connect Beam to mobile money via:

- A **payment aggregator** (e.g. Flutterwave, Chipper, Cellulant, etc.)
  - Pros: easier onboarding, one API for multiple wallets/banks.
- Or **direct mobile money APIs**:
  - M‑Pesa:
    - Safaricom M‑Pesa APIs (C2B, B2C, STK Push).
  - Airtel Money:
    - Airtel Money Open APIs / aggregator-provided interfaces.

Your backend (not the PWA itself) calls these APIs.

### 2. Receiving funds into Beam (cash-in)

User flow in the UI:

1. User taps **“Add money”** in the app.
2. Chooses source:
   - **M‑Pesa STK Push**
   - **Airtel Money**
   - Bank card / other.
3. Enters **amount** and confirms.

Backend flow:

1. App sends a “cash-in intent” to your backend:
   - `userId`, `mobileNumber`, `provider`, `amount`.
2. Backend calls:
   - **M‑Pesa** STK Push or C2B:
     - Initiates a push to the user’s phone.
     - User confirms with M‑Pesa PIN on their device.
   - **Airtel Money** equivalent API:
     - Initiates a debit from the user’s Airtel wallet.
3. Once the provider confirms success (webhook or polling):
   - You **credit the user’s internal Beam balance** on your off-chain ledger.
   - Log a transaction: `type = "cash-in", providerTxId = ...`.
4. The PWA refreshes the balance via API.

### 3. Sending funds out from Beam (cash-out)

User flow:

1. User taps **“Cash out”** or “Send to M‑Pesa / Airtel”.
2. Enters:
   - recipient phone number
   - provider (M‑Pesa / Airtel Money)
   - amount.
3. Confirms with PIN/biometrics.

Backend flow:

1. Verify:
   - user balance ≥ amount + any fee,
   - request signed and authenticated.
2. Debit user’s Beam balance in the internal ledger.
3. Call external provider API:
   - **M‑Pesa B2C** (Business to Customer) to send funds to an M‑Pesa wallet.
   - **Airtel Money payout** API to send funds to an Airtel wallet.
4. If provider confirms success:
   - Mark transaction as **settled**.
   - If failure:
     - Roll back the debit or credit back the amount.
5. Update the PWA activity timeline with a clear status:
   - Pending, Completed, Failed, Reversed.

### 4. Compliance and limits

To go live in production, you must:

- Implement **KYC**:
  - Identity verification, phone number verification, possibly document upload.
- Enforce **limits**:
  - per-transaction cap
  - daily/monthly transaction and volume caps
  - per-tier limits (unverified vs verified accounts).
- Keep **audit logs** and **tamper-evident** records of:
  - ledger changes
  - API calls to M‑Pesa/Airtel
  - access to sensitive operations.

