# Beam Wallet Backend — Phase 1 (Foundation)

This is a **Fastify + PostgreSQL + Prisma** backend for the Beam P2P Wallet PWA. Phase 1 covers:

- ✅ User registration with handle, phone, and 6-digit PIN
- ✅ Login with phone and PIN
- ✅ JWT-based authentication
- ✅ `/auth/me` endpoint to retrieve current user
- ✅ Placeholder transaction routes (Phase 2)
- ✅ Database schema with all tables ready for future phases

## Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Fastify (lightweight, schema-validating, extremely fast)
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Auth**: JWT (access tokens) + bcryptjs for PIN hashing
- **Security**: Helmet, CORS

## Prerequisites

1. **Node.js 18+**: https://nodejs.org/
2. **PostgreSQL 12+**: https://www.postgresql.org/download/

   - On Ubuntu/Debian: `sudo apt update && sudo apt install postgresql postgresql-contrib`
   - On macOS (Homebrew): `brew install postgresql`
   - On Windows: Download from https://www.enterprisedb.com/

3. **npm, pnpm, or yarn** (included with Node.js)

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
# or
pnpm install
```

### 2. Set Up PostgreSQL

First, ensure PostgreSQL is running:

```bash
# On macOS
brew services start postgresql

# On Ubuntu/Debian
sudo systemctl start postgresql

# On Windows, PostgreSQL usually starts automatically
```

Create a database for the app:

```bash
# Connect to PostgreSQL
psql -U postgres

# In the psql prompt, create the database
CREATE DATABASE beam_wallet;

# Exit
\q
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and update the DATABASE_URL:

```bash
cp .env.example .env
```

Edit `.env`:

```env
# Use your actual PostgreSQL credentials
DATABASE_URL="postgresql://postgres:password@localhost:5432/beam_wallet"
JWT_SECRET="your-secure-random-string-here"
CORS_ORIGIN="http://localhost:5173"
PORT=3000
```

To generate a strong JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 4. Set Up Prisma

Generate Prisma client:

```bash
npm run prisma:generate
```

Run migrations to create tables:

```bash
npm run prisma:migrate
```

When prompted for the migration name, enter something like `init`.

### 5. Start the Server

```bash
npm run dev
```

You should see:

```
✅ Server running at http://0.0.0.0:3000
🔍 Frontend should be configured to POST/GET to http://localhost:3000
```

## API Endpoints (Phase 1)

### Authentication

#### `POST /auth/register`

Register a new user.

**Request:**

```json
{
  "handle": "john_doe",
  "phone": "+254712345678",
  "pin": "123456"
}
```

**Response:**

```json
{
  "accessToken": "eyJhbGc...",
  "refreshToken": "",
  "user": {
    "id": 1,
    "handle": "john_doe",
    "phone": "+254712345678",
    "kycStatus": "unverified"
  }
}
```

**Validation:**

- `handle`: 3+ characters, alphanumeric + underscore, lowercase, unique
- `phone`: Kenya (+254) or US/Canada (+1), normalized automatically
- `pin`: Exactly 6 digits

---

#### `POST /auth/login`

Login with phone and PIN.

**Request:**

```json
{
  "phone": "+254712345678",
  "pin": "123456"
}
```

**Response:**

```json
{
  "accessToken": "eyJhbGc...",
  "refreshToken": "",
  "user": { ... }
}
```

---

#### `GET /auth/me`

Get current user info (requires token).

**Headers:**

```
Authorization: Bearer <accessToken>
```

**Response:**

```json
{
  "id": 1,
  "handle": "john_doe",
  "phone": "+254712345678",
  "kycStatus": "unverified",
  "balance": 0,
  "createdAt": "2026-03-09T15:30:00Z"
}
```

---

### Transactions (Phase 2)

#### `GET /balance`

Get current balance (requires token).

**Response:**

```json
{
  "amount": 5000,
  "currency": "KES",
  "lastUpdated": "2026-03-09T15:30:00Z"
}
```

---

#### `GET /transactions?page=1&pageSize=20`

Get transaction history (requires token).

**Response:**

```json
{
  "transactions": [
    {
      "id": 1,
      "type": "out",
      "fromHandle": "john_doe",
      "toHandle": "jane_smith",
      "amount": 1000,
      "status": "completed",
      "note": "Lunch money",
      "createdAt": "2026-03-09T14:20:00Z"
    }
  ],
  "total": 1,
  "page": 1,
  "pageSize": 20
}
```

---

## Testing with curl or Postman

### Register

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"handle": "testuser", "phone": "+254712345678", "pin": "123456"}'
```

### Login

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"phone": "+254712345678", "pin": "123456"}'
```

### Get Current User

```bash
curl -X GET http://localhost:3000/auth/me \
  -H "Authorization: Bearer <accessToken>"
```

Replace `<accessToken>` with the token from the register/login response.

## Connecting to Your Frontend

Update your frontend (Vite React app) to call the backend. In your `useSend.ts` or API hooks:

```typescript
const API_BASE = 'http://localhost:3000';

export async function registerUser(handle: string, phone: string, pin: string) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ handle, phone, pin }),
  });
  return res.json();
}

export async function loginUser(phone: string, pin: string) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, pin }),
  });
  return res.json();
}

export async function getCurrentUser(token: string) {
  const res = await fetch(`${API_BASE}/auth/me`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });
  return res.json();
}
```

Store the `accessToken` in localStorage (or IndexedDB) and include it in all authenticated requests.

## Next: Phase 2 — The Ledger

Phase 2 will add:

- Atomic P2P transfers with idempotency keys
- Balance checks and row-level locking
- Redis for rate limiting
- Trusted device tracking
- More comprehensive error handling

## Debugging

### Prisma Studio

View/edit your database in a nice GUI:

```bash
npm run prisma:studio
```

Opens at `http://localhost:5555`

### Check Database Migrations

```bash
npm run prisma:migrate
```

Lists all migrations and their status.

### View Logs

Fastify logs are printed to stdout. Set `NODE_ENV=production` to see only errors.

## Troubleshooting

### `ECONNREFUSED` when starting the server

- PostgreSQL isn't running. Start it:
  - macOS: `brew services start postgresql`
  - Ubuntu: `sudo systemctl start postgresql`

### `ERROR: Database "beam_wallet" does not exist`

- Create the database:
  ```bash
  createdb beam_wallet
  ```

### `P2002: Unique constraint failed`

- A phone or handle was already registered. Try with a different one.

### Port 3000 already in use

- Change the port:
  ```bash
  PORT=3001 npm run dev
  ```

## File Structure

```
backend/
├── src/
│   ├── index.ts              # Main server entry
│   ├── routes/
│   │   ├── auth.ts           # Register, login, /me
│   │   └── transactions.ts   # Balance, transaction history (Phase 2+)
│   ├── utils/
│   │   ├── prisma.ts         # Prisma client singleton
│   │   ├── jwt.ts            # JWT utilities
│   │   ├── hash.ts           # PIN hashing (bcryptjs)
│   │   ├── phone.ts          # Phone validation & normalization
│   │   └── auth.ts           # Auth middleware
│   └── types/
│       └── api.ts            # TypeScript interfaces for requests/responses
├── prisma/
│   └── schema.prisma         # Database schema
├── .env.example              # Environment variables template
├── package.json
├── tsconfig.json
└── README.md
```

## Security Notes (Before Production)

⚠️ **This is Phase 1 — for development only. Before going live:**

1. ✅ Use bcryptjs to hash PINs (done)
2. ✅ Validate phone numbers (done)
3. ⚠️ TODO: Add rate limiting (Redis)
4. ⚠️ TODO: Implement refresh tokens with expiration
5. ⚠️ TODO: Add device binding and session management
6. ⚠️ TODO: Use HTTPS in production
7. ⚠️ TODO: Set strong JWT_SECRET (not hardcoded)
8. ⚠️ TODO: Add request logging and monitoring
9. ⚠️ TODO: Implement KYC (Phase 4+)
10. ⚠️ TODO: Add audit logs

For production deployment on Railway:

```bash
# Ensure environment variables are set in Railway dashboard
# Set NODE_ENV=production
# Use a strong JWT_SECRET
# Connect to a managed PostgreSQL instance
# Set CORS_ORIGIN to your frontend URL (e.g., https://yourapp.com)
```

## Support

For issues or questions, check the roadmap in the original documentation or contact the team.

Happy building! 🚀
