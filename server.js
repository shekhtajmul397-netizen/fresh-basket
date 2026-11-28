require("dotenv").config();
const express = require("express");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const path = require("path");

const app = express();
app.use(express.json());
app.use(express.static(__dirname));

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

// ==================================
// FRESH BASKET MULTILINGUAL AI
// ==================================

const groceryProducts = [
  { name: "Farm Fresh Apples", price: "₹160 / 1 kg" },
  { name: "Sweet Bananas", price: "₹55 / 1 dozen" },
  { name: "Juicy Oranges", price: "₹90 / 1 kg" },
  { name: "Green Broccoli", price: "₹70 / 1 piece" },
  { name: "Red Tomatoes", price: "₹35 / 1 kg" },
  { name: "Crunchy Carrots", price: "₹45 / 1 kg" },
  { name: "Fresh Milk", price: "₹32 / 500 ml" },
  { name: "Farm Butter", price: "₹58 / 100 g" },
  { name: "Basmati Rice", price: "₹120 / 1 kg" },
  { name: "Wheat Flour", price: "₹48 / 1 kg" },
  { name: "Cooking Oil", price: "₹145 / 1 litre" },
  { name: "Oat Cookies", price: "₹65 / 1 pack" }
];

app.post("/api/assistant", async (req, res) => {
  try {
    const message = String(req.body.message || "").trim();

    if (!message) {
      return res.status(400).json({
        error: "Please enter your question."
      });
    }

    if (!process.env.OPENAI_API_KEY) {
      return res.status(503).json({
        error: "AI assistant is not configured yet."
      });
    }

    const response = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: "gpt-5.5",

          instructions: `
You are Fresh Basket Grocery Store AI Assistant.

Reply in the same language as the customer.
Support Hindi, English and other languages you understand.

Help customers with:
1. Grocery products
2. Product prices
3. Home delivery
4. Store pickup
5. Razorpay payment
6. Order related questions

Available products:
${JSON.stringify(groceryProducts)}

Delivery fee: ₹30 (demo fee).
Store pickup: Free.

Razorpay payment is available only after the store owner
configures the payment keys.

IMPORTANT:
Do not invent product prices or stock information.
Live order tracking is not available yet.
Never claim that an order is confirmed or tracked.
Never ask for OTP, password or card details.
          `,

          input: message,
          max_output_tokens: 400
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("AI API error:", data.error);
      return res.status(502).json({
        error: "AI is temporarily unavailable."
      });
    }

    res.json({
      answer: data.output_text ||
        "Sorry, please try again."
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Something went wrong."
    });
  }
});app.listen(process.env.PORT || 3000, () => {
  console.log(`Fresh Basket is running on http://localhost:${process.env.PORT || 3000}`);
});
