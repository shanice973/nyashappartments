// Minimal file-based store for zero-database deployment.
// Centralizes all booking, invoice, unit inventory, and message operations.

const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "..", "data.json");

const SEED_UNITS = [
  {
    id: "kilimani-loft",
    name: "Kilimani One-Bed Loft",
    meta: "1 bed · 1 bath · sleeps 2 · Kilimani, Nairobi",
    price: 7000,
    image: "assets/kilimani_loft.png",
    color: "linear-gradient(160deg, #2F5D62, #1B2B22)",
    description: "Sun-drenched modern loft with high ceiling windows, fast 100Mbps fiber internet, fully equipped kitchen, and 24/7 guarded security in the heart of Kilimani."
  },
  {
    id: "westlands-2br",
    name: "Westlands Two-Bed Apartment",
    meta: "2 bed · 2 bath · sleeps 4 · Westlands, Nairobi",
    price: 11500,
    image: "assets/westlands_apartment.png",
    color: "linear-gradient(160deg, #A66E1E, #1B2B22)",
    description: "Plush 2-bedroom executive suite with city skyline balcony, smart TV, swimming pool access, and walking distance to Westlands restaurants."
  },
  {
    id: "karen-cottage",
    name: "Karen Garden Cottage",
    meta: "1 bed · 1 bath · sleeps 3 · Karen, Nairobi",
    price: 9000,
    image: "assets/karen_cottage.png",
    color: "linear-gradient(160deg, #3A4A3E, #1B2B22)",
    description: "Peaceful sanctuary nestled in Karen greenery featuring a private stone fireplace, outdoor deck, lush gardens, and tranquil wildlife surrounds."
  },
  {
    id: "cbd-studio",
    name: "CBD Business Studio",
    meta: "Studio · 1 bath · sleeps 2 · Nairobi CBD",
    price: 5500,
    image: "assets/cbd_studio.png",
    color: "linear-gradient(160deg, #C98A2B, #1B2B22)",
    description: "Compact corporate studio with dedicated workstation, blackout curtains, keyless entry, and immediate access to central business hubs."
  },
  {
    id: "runda-villa",
    name: "Runda Family Villa",
    meta: "4 bed · 3 bath · sleeps 8 · Runda, Nairobi",
    price: 22000,
    image: "assets/runda_villa.png",
    color: "linear-gradient(160deg, #2F5D62, #3A4A3E)",
    description: "Luxurious 4-bedroom gated residence featuring a private swimming pool, expansive lawn for family gatherings, double garage, and chef kitchen."
  },
  {
    id: "diani-beach",
    name: "Diani Beach House",
    meta: "3 bed · 2 bath · sleeps 6 · Diani, Kwale",
    price: 18000,
    image: "assets/diani_beach_house.png",
    color: "linear-gradient(160deg, #A66E1E, #2F5D62)",
    description: "Beachfront sanctuary situated right on Diani's white sands. Features open-air ocean view patio, private housekeeper, and direct beach access."
  }
];

function load() {
  if (!fs.existsSync(DB_PATH)) {
    const initial = { units: SEED_UNITS, bookings: {}, invoiceSeq: {}, contacts: [] };
    save(initial);
    return initial;
  }
  const data = JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
  if (!data.units || data.units.length === 0) {
    data.units = SEED_UNITS;
    save(data);
  }
  return data;
}

function save(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

function getUnits() {
  const data = load();
  return data.units || SEED_UNITS;
}

function getUnitById(id) {
  const units = getUnits();
  return units.find((u) => u.id === id) || null;
}

/** Check if dates overlap with any confirmed/paid booking for the unit. */
function checkAvailability(unitId, checkinStr, nights) {
  const data = load();
  const reqStart = new Date(checkinStr).getTime();
  const reqEnd = reqStart + nights * 86400000;

  const conflicting = Object.values(data.bookings).find((b) => {
    if (b.unit.id !== unitId || b.status !== "paid") return false;
    const bStart = new Date(b.checkin).getTime();
    const bEnd = bStart + b.nights * 86400000;
    return reqStart < bEnd && reqEnd > bStart;
  });

  return { available: !conflicting, conflictingBooking: conflicting || null };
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

function createContactSubmission(msg) {
  const data = load();
  if (!data.contacts) data.contacts = [];
  const record = { ...msg, id: "msg-" + Date.now(), createdAt: new Date().toISOString() };
  data.contacts.push(record);
  save(data);
  return record;
}

module.exports = {
  getUnits,
  getUnitById,
  checkAvailability,
  createPendingBooking,
  getBooking,
  markBookingPaid,
  markBookingFailed,
  getInvoiceByNumber,
  createContactSubmission,
};

