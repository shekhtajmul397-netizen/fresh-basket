require("dotenv").config();
const express = require("express");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const path = require("path");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const hasKeys = process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET;
const razorpay = hasKeys ? new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
}) : null;

app.get("/api/config", (_req, res) => {
  res.json({ keyId: process.env.RAZORPAY_KEY_ID || "" });
});

app.post("/api/create-order", async (req, res) => {
  try {
    if (!razorpay) return res.status(503).json({ error: "Razorpay keys are not configured. Add them to .env first." });
    const amount = Number(req.body.amount);
    if (!Number.isInteger(amount) || amount < 100 || amount > 50000000) {
      return res.status(400).json({ error: "Invalid order amount." });
    }
    const order = await razorpay.orders.create({
      amount,
      currency: "INR",
      receipt: `fb_${Date.now()}`
    });
    res.json(order);
  } catch (err) {
    console.error("Create order failed:", err.message);
    res.status(500).json({ error: "Could not create payment order." });
  }
});

app.post("/api/verify-payment", (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!process.env.RAZORPAY_KEY_SECRET) return res.status(503).json({ error: "Payment verification is not configured." });
  const expected = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(razorpay_signature || "");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(400).json({ verified: false, error: "Payment signature verification failed." });
  }
  // TODO: Save the verified order/payment to your database and trigger fulfilment.
  res.json({ verified: true, message: "Payment verified successfully." });
});

app.listen(process.env.PORT || 3000, () => {
  console.log(`Fresh Basket is running on http://localhost:${process.env.PORT || 3000}`);
});
