require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const { stkPush, MODE } = require("./src/daraja");
const store = require("./src/store");

const app = express();
app.use(cors());
app.use(express.json());

// Serve assets folder statically if needed
app.use("/assets", express.static(path.join(__dirname, "..", "assets")));

const PORT = process.env.PORT || 4000;

// ---------------------------------------------------------------
// GET /api/units
// Returns property units list with image paths & descriptions
// ---------------------------------------------------------------
app.get("/api/units", (req, res) => {
  res.json(store.getUnits());
});

// ---------------------------------------------------------------
// GET /api/units/:id
// Returns single unit details
// ---------------------------------------------------------------
app.get("/api/units/:id", (req, res) => {
  const unit = store.getUnitById(req.params.id);
  if (!unit) return res.status(404).json({ error: "Unit not found." });
  res.json(unit);
});

// ---------------------------------------------------------------
// POST /api/check-availability
// Checks if selected dates are available for a given unit
// ---------------------------------------------------------------
app.post("/api/check-availability", (req, res) => {
  const { unitId, checkin, nights } = req.body;
  if (!unitId || !checkin || !nights) {
    return res.status(400).json({ error: "Missing unitId, checkin, or nights." });
  }
  const result = store.checkAvailability(unitId, checkin, parseInt(nights, 10));
  res.json(result);
});

// ---------------------------------------------------------------
// POST /api/mpesa/stk-push
// Frontend calls this with booking details + phone number.
// ---------------------------------------------------------------
app.post("/api/mpesa/stk-push", async (req, res) => {
  try {
    const { phone, unit, nights, checkin, name, subtotal, serviceFee, total } = req.body;

    if (!phone || !unit || !total) {
      return res.status(400).json({ error: "Missing phone, unit, or total." });
    }

    // Check availability first
    const avail = store.checkAvailability(unit.id, checkin, nights);
    if (!avail.available) {
      return res.status(409).json({ error: "Unit is already booked for these dates." });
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
// ---------------------------------------------------------------
app.get("/api/mpesa/status/:id", (req, res) => {
  const booking = store.getBooking(req.params.id);
  if (!booking) return res.status(404).json({ error: "Unknown booking." });
  res.json(booking);
});

// ---------------------------------------------------------------
// POST /api/mpesa/callback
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

    res.json({ ResultCode: 0, ResultDesc: "Accepted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------
// GET /api/invoices/:invoiceNumber
// ---------------------------------------------------------------
app.get("/api/invoices/:invoiceNumber", (req, res) => {
  const booking = store.getInvoiceByNumber(req.params.invoiceNumber.trim().toUpperCase());
  if (!booking) return res.status(404).json({ error: "Invoice not found." });
  res.json(booking);
});

// ---------------------------------------------------------------
// POST /api/contact
// ---------------------------------------------------------------
app.post("/api/contact", (req, res) => {
  const { name, email, phone, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ error: "Name, email, and message are required." });
  }
  const record = store.createContactSubmission({ name, email, phone, message });
  res.json({ ok: true, message: "Thank you! Your message has been received.", record });
});

app.get("/", (req, res) => {
  res.json({ ok: true, service: "nyash-houses-backend", mpesaMode: MODE });
});

app.listen(PORT, () => {
  console.log(`Nyash Houses backend running on http://localhost:${PORT}  (M-Pesa mode: ${MODE})`);
});

