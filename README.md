# Donation Link

Educational Stripe Checkout prototype. **Test mode only; not a production payment service.** The static interface requires a local Node.js server. GitHub Pages cannot execute the backend.

## Clean checkout (Windows PowerShell)

Install Git and Node.js 22, then run:

```powershell
git clone https://github.com/Tyler-Keesee/Donation-Link.git
cd Donation-Link
npm ci
node server.js
```

Open http://localhost:3000/. No API key is needed to inspect the interface. Checkout stays disabled without a Stripe test-mode key. If you choose to test the provider integration, use only your own test key in a local untracked .env file (STRIPE_SECRET_KEY); never commit credentials. No real donations are accepted by this prototype.

Run `node --test tests/checkout.test.cjs` for local API tests using a fake Stripe client. These tests do not contact Stripe or create charges. The success page is not payment verification; production use would require verified webhooks, authorization decisions, security review and deployment configuration.
