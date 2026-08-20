require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { stkPush, MODE } = require("./src/daraja");
const store = require("./src/store");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;

// ---------------------------------------------------------------
// POST /api/mpesa/stk-push
// Frontend calls this with booking details + phone number.
// Sends the M-Pesa prompt, stores the booking as "pending" against
// the checkoutRequestId Safaricom gives back, and returns that ID
// so the frontend can poll /status.
// ---------------------------------------------------------------
app.post("/api/mpesa/stk-push", async (req, res) => {
  try {
    const { phone, unit, nights, checkin, name, subtotal, serviceFee, total } = req.body;

    if (!phone || !unit || !total) {
      return res.status(400).json({ error: "Missing phone, unit, or total." });
    }

    const { checkoutRequestId, mocked } = await stkPush({
      phone,
      amount: total,
      accountReference: `Nyash-${unit.id || unit.name}`,
      description: `Booking: ${unit.name}`,
    });

    store.createPendingBooking(checkoutRequestId, {
      phone, unit, nights, checkin, name, subtotal, serviceFee, total,
    });

    // In mock mode there's no real Safaricom callback coming, so we
    // simulate it here after a short delay, exactly like a guest
    // entering their PIN would trigger in real life.
    if (mocked) {
      setTimeout(() => {
        store.markBookingPaid(checkoutRequestId, "MOCK" + Date.now());
      }, 3000);
    }

    res.json({ checkoutRequestId, mode: MODE });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------
// GET /api/mpesa/status/:checkoutRequestId
// Frontend polls this every couple of seconds after sending the
// prompt, until status is "paid" or "failed".
// ---------------------------------------------------------------
app.get("/api/mpesa/status/:id", (req, res) => {
  const booking = store.getBooking(req.params.id);
  if (!booking) return res.status(404).json({ error: "Unknown booking." });
  res.json(booking);
});

// ---------------------------------------------------------------
// POST /api/mpesa/callback
// Safaricom calls THIS endpoint directly (sandbox/live mode only)
// once the guest confirms or cancels the prompt on their phone.
// Must be a publicly reachable URL — see .env.example.
// ---------------------------------------------------------------
app.post("/api/mpesa/callback", (req, res) => {
  try {
    const stkCallback = req.body?.Body?.stkCallback;
    if (!stkCallback) return res.status(400).json({ error: "Unexpected payload." });

    const checkoutRequestId = stkCallback.CheckoutRequestID;
    const resultCode = stkCallback.ResultCode;

    if (resultCode === 0) {
      const items = stkCallback.CallbackMetadata?.Item || [];
      const receipt = items.find((i) => i.Name === "MpesaReceiptNumber")?.Value;
      store.markBookingPaid(checkoutRequestId, receipt);
    } else {
      store.markBookingFailed(checkoutRequestId, stkCallback.ResultDesc);
    }

    // Safaricom just needs a 200 to stop retrying the callback.
    res.json({ ResultCode: 0, ResultDesc: "Accepted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------
// GET /api/invoices/:invoiceNumber
// Lets you (or a guest with the link) pull up an invoice later.
// ---------------------------------------------------------------
app.get("/api/invoices/:invoiceNumber", (req, res) => {
  const booking = store.getInvoiceByNumber(req.params.invoiceNumber);
  if (!booking) return res.status(404).json({ error: "Invoice not found." });
  res.json(booking);
});

app.get("/", (req, res) => {
  res.json({ ok: true, service: "nyash-houses-backend", mpesaMode: MODE });
});

app.listen(PORT, () => {
  console.log(`Nyash Houses backend running on http://localhost:${PORT}  (M-Pesa mode: ${MODE})`);
});
