// Minimal file-based store so this runs with zero external database
// setup. Swap this module for a real Postgres/MySQL/Mongo layer when
// you're ready to go to production — every other file only calls the
// functions exported here, so that's the one place to change.

const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "..", "data.json");

function load() {
  if (!fs.existsSync(DB_PATH)) {
    return { bookings: {}, invoiceSeq: {} };
  }
  return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
}

function save(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

/** Create a pending booking, keyed by the M-Pesa checkout request ID. */
function createPendingBooking(checkoutRequestId, booking) {
  const data = load();
  data.bookings[checkoutRequestId] = {
    ...booking,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  save(data);
}

function getBooking(checkoutRequestId) {
  const data = load();
  return data.bookings[checkoutRequestId] || null;
}

/** Mark a booking paid and attach a freshly issued invoice number. */
function markBookingPaid(checkoutRequestId, mpesaReceipt) {
  const data = load();
  const booking = data.bookings[checkoutRequestId];
  if (!booking) return null;

  const year = new Date().getFullYear();
  data.invoiceSeq[year] = (data.invoiceSeq[year] || 100) + 1;
  const invoiceNumber = `NH-${year}-${String(data.invoiceSeq[year]).padStart(4, "0")}`;

  booking.status = "paid";
  booking.mpesaReceipt = mpesaReceipt;
  booking.invoiceNumber = invoiceNumber;
  booking.paidAt = new Date().toISOString();

  save(data);
  return booking;
}

function markBookingFailed(checkoutRequestId, reason) {
  const data = load();
  const booking = data.bookings[checkoutRequestId];
  if (!booking) return null;
  booking.status = "failed";
  booking.failReason = reason;
  save(data);
  return booking;
}

function getInvoiceByNumber(invoiceNumber) {
  const data = load();
  return Object.values(data.bookings).find((b) => b.invoiceNumber === invoiceNumber) || null;
}

module.exports = {
  createPendingBooking,
  getBooking,
  markBookingPaid,
  markBookingFailed,
  getInvoiceByNumber,
};
