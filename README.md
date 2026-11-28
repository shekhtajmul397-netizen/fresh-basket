# Fresh Basket Grocery Store

A responsive grocery storefront with cart, delivery/store-pickup selection, and a Razorpay server-side order + signature verification starter.

## Run locally
1. Install Node.js (18+).
2. In this folder run: `npm install`
3. Copy `.env.example` to `.env`.
4. Add your Razorpay **test** Key ID and Key Secret to `.env`.
5. Run: `npm start`
6. Open `http://localhost:3000`

## Razorpay setup
- Create a Razorpay account and use test keys first.
- Keep `RAZORPAY_KEY_SECRET` only in `.env` on the server. Never put it in browser code or share it publicly.
- The browser requests an order from `/api/create-order`; the server creates the Razorpay order.
- The payment callback is checked by `/api/verify-payment`.
- Before accepting real orders, add a database, persist verified orders, configure delivery/pickup operations, and test webhooks and refunds.
- Replace the demo contact, address, product catalogue, delivery fees, and policies with your real business details.

This is a starter implementation, not a hosted/live store. Do not accept live payments until the merchant account, keys, backend hosting, database, and order fulfilment process are configured and tested.
