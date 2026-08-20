// All Safaricom Daraja API calls live in this one file.
// MPESA_MODE controls behaviour (see .env.example):
//   mock    -> no network calls, simulates success after a short delay
//   sandbox -> calls Safaricom's test environment
//   live    -> calls Safaricom's production environment

const MODE = process.env.MPESA_MODE || "mock";

const BASE_URL =
  MODE === "live"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";

function timestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return (
    d.getFullYear() +
    pad(d.getMonth() + 1) +
    pad(d.getDate()) +
    pad(d.getHours()) +
    pad(d.getMinutes()) +
    pad(d.getSeconds())
  );
}

/** Normalizes a Kenyan number like "0712345678" or "+254712345678" to "254712345678". */
function formatPhone(phone) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("254")) return digits;
  if (digits.startsWith("0")) return "254" + digits.slice(1);
  if (digits.startsWith("7") || digits.startsWith("1")) return "254" + digits;
  return digits;
}

async function getAccessToken() {
  const key = process.env.MPESA_CONSUMER_KEY;
  const secret = process.env.MPESA_CONSUMER_SECRET;
  const creds = Buffer.from(`${key}:${secret}`).toString("base64");

  const res = await fetch(`${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${creds}` },
  });
  if (!res.ok) throw new Error(`Daraja auth failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return data.access_token;
}

/**
 * Sends an STK Push prompt to the guest's phone.
 * Returns { checkoutRequestId } that the frontend/backend then track
 * to know when Safaricom confirms the payment via the callback.
 */
async function stkPush({ phone, amount, accountReference, description }) {
  if (MODE === "mock") {
    // No real network call. Fabricate an ID and resolve it automatically
    // a few seconds later inside server.js's mock scheduler.
    const checkoutRequestId = "mock-" + Math.random().toString(36).slice(2, 12);
    return { checkoutRequestId, mocked: true };
  }

  const shortcode = process.env.MPESA_SHORTCODE;
  const passkey = process.env.MPESA_PASSKEY;
  const ts = timestamp();
  const password = Buffer.from(`${shortcode}${passkey}${ts}`).toString("base64");

  const token = await getAccessToken();

  const res = await fetch(`${BASE_URL}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: ts,
      TransactionType: "CustomerPayBillOnline",
      Amount: Math.round(amount),
      PartyA: formatPhone(phone),
      PartyB: shortcode,
      PhoneNumber: formatPhone(phone),
      CallBackURL: process.env.MPESA_CALLBACK_URL,
      AccountReference: accountReference || "Nyash Houses",
      TransactionDesc: description || "Booking payment",
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.CheckoutRequestID) {
    throw new Error(`STK push failed: ${JSON.stringify(data)}`);
  }
  return { checkoutRequestId: data.CheckoutRequestID, mocked: false };
}

module.exports = { stkPush, formatPhone, MODE };
