# Re:Play — Setup Guide

Re:Play is a circular economy marketplace for discontinued toys and spare parts.

| Part | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS |
| Backend | Node.js, Express.js (REST API) |
| Database and accounts | Firebase Cloud Firestore and Firebase Authentication (through the Firebase Admin SDK on the server) |
| Email | Resend (Want-to-Buy match and order emails) |
| Payments | Demonstration mode: checkout completes the order without charging real money |

## 1. Requirements
- Node.js 18 or newer
- A Firebase project with **Authentication (Email/Password)** and **Cloud Firestore** enabled
- A Resend account (free) for emails

## 2. Firebase
1. Firebase Console > Project settings > **General** > add a Web app. Copy its config values into `frontend/.env`.
2. Firebase Console > Project settings > **Service accounts** > Generate new private key. Copy the values into `backend/.env`.
3. Publish the security rules (the browser never reads Firestore directly; all data goes through the backend):
   ```bash
   cd backend
   node src/scripts/deployFirestoreRules.js
   ```

## 3. Resend (email)
1. Create an API key at resend.com > API Keys and put it in `backend/.env` as `RESEND_API_KEY`.
2. Without a verified domain, Resend only delivers to the email address of the Resend account owner.
   To email every user, verify a domain in Resend and set `RESEND_FROM` (for example `Re:Play <noreply@your-domain.com>`).

## 4. Backend
```bash
cd backend
copy .env.example .env      # then fill in the values
npm install
npm run dev                 # API on http://localhost:4000
```
Optional scripts (run from `backend/`):
- `node src/scripts/seedTestAccounts.js` creates the buyer, seller and admin test accounts (set the `TEST_*_PASSWORD` values in `.env` first)
- `node src/scripts/seedDemoData.js` adds demo sellers, listings, offers and orders
- `node src/scripts/e2eTest.js` runs the end-to-end API test (backend must be running)

## 5. Frontend
```bash
cd frontend
copy .env.example .env      # then fill in the Firebase web config and VITE_API_URL
npm install
npm run dev                 # website on http://localhost:5173
```

## Folder structure
```
RePlay/
├── firestore.rules                 Firestore security rules (deny all direct browser access)
├── backend/
│   ├── src/index.js                Express app entry point
│   ├── src/lib/                    Firebase Admin setup, helpers
│   ├── src/middleware/             auth (Firebase ID tokens), rate limits, validation
│   ├── src/routes/ + controllers/  listings, wtb, checkout, offers, orders, profile, admin, ...
│   ├── src/services/               matchService (WTB matching), checkoutService, voucherService, notificationService
│   └── src/scripts/                seeding, rules deployment, end-to-end test
└── frontend/
    └── src/
        ├── lib/                    firebase.js (Authentication only), api.js, checkout.js
        ├── context/                AuthContext, AppDataContext
        ├── components/             layout, listings, wtb, landing, ui
        └── pages/                  Home, Listings, ListingDetail, Cart, CheckoutSuccess, dashboards, admin, ...
```
