# DirectRent AI

DirectRent AI is a housing concierge prototype built with Next.js that helps users browse rental properties, interact with an AI assistant, and reserve listings through Stripe Checkout with automatic webhook-driven status updates (`AVAILABLE` -> `RESERVED`).

## Key Features
- **Property Listings & Status Tracking:** Displays rental listings and updates property availability (`AVAILABLE` to `RESERVED`) when a reservation payment completes.
- **AI Concierge:** Assists users with property discovery and rental inquiries.
- **Stripe Test Mode Checkout & Webhooks:** Creates Stripe Checkout sessions for deposits/rent and processes `checkout.session.completed` events via `/api/webhooks/stripe` (with webhook signature verification).

## Environment Variables
Create a local `.env.local` file in the project root (do **not** commit `.env.local` to Git):

```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
GEMINI_API_KEY=...
# Add any public or additional keys used by your app here
