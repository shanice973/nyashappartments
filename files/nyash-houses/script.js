/* =========================================================
   NYASH HOUSES — demo logic

   If the backend (see /backend) is running, set API_BASE below
   and this page will use the REAL flow: a real STK push request,
   status polling, and a server-issued invoice number.

   If API_BASE is null, the page falls back to a fully self-contained
   simulation — no server needed — so this front end still works as
   a standalone sample.
   ========================================================= */

const API_BASE = null; // e.g. "http://localhost:4000" once the backend is running

// ---------- DATA ----------
const UNITS = [
  {
    id: "kilimani-loft",
    name: "Kilimani One-Bed Loft",
    meta: "1 bed · 1 bath · sleeps 2 · Kilimani, Nairobi",
    price: 7000,
    color: "linear-gradient(160deg, #2F5D62, #1B2B22)",
  },
  {
    id: "westlands-2br",
    name: "Westlands Two-Bed Apartment",
    meta: "2 bed · 2 bath · sleeps 4 · Westlands, Nairobi",
    price: 11500,
    color: "linear-gradient(160deg, #A66E1E, #1B2B22)",
  },
  {
    id: "karen-cottage",
    name: "Karen Garden Cottage",
    meta: "1 bed · 1 bath · sleeps 3 · Karen, Nairobi",
    price: 9000,
    color: "linear-gradient(160deg, #3A4A3E, #1B2B22)",
  },
  {
    id: "cbd-studio",
    name: "CBD Business Studio",
    meta: "Studio · 1 bath · sleeps 2 · Nairobi CBD",
    price: 5500,
    color: "linear-gradient(160deg, #C98A2B, #1B2B22)",
  },
  {
    id: "runda-villa",
    name: "Runda Family Villa",
    meta: "4 bed · 3 bath · sleeps 8 · Runda, Nairobi",
    price: 22000,
    color: "linear-gradient(160deg, #2F5D62, #3A4A3E)",
  },
  {
    id: "diani-beach",
    name: "Diani Beach House",
    meta: "3 bed · 2 bath · sleeps 6 · Diani, Kwale",
    price: 18000,
    color: "linear-gradient(160deg, #A66E1E, #2F5D62)",
  },
];

const FAQS = [
  {
    q: "How do I pay for a booking?",
    a: "When you book, you'll get an M-Pesa payment prompt (STK push) sent straight to your phone. Enter your PIN there to confirm — the money goes directly into the Nyash Houses business till, and your booking is locked in immediately.",
  },
  {
    q: "Do I get a receipt or invoice?",
    a: "Yes. The moment payment clears, an invoice is generated automatically with its own invoice number. You can download it, print it, or have it emailed to you.",
  },
  {
    q: "Can I change my dates after booking?",
    a: "Reach out at least 48 hours before check-in and we'll move your dates where availability allows, at no extra fee.",
  },
  {
    q: "Is there a minimum number of nights?",
    a: "Most units have a 1-night minimum. Stays of 7 nights or longer automatically qualify for a lower nightly rate.",
  },
  {
    q: "What's included at check-in?",
    a: "Clean linen, basic toiletries, WiFi, and a welcome guide with the access code and house rules — sent to you before you arrive.",
  },
];

// ---------- STATE ----------
let currentBooking = null;

// ---------- INIT ----------
document.getElementById("year").textContent = new Date().getFullYear();
renderUnits();
renderFAQ();
setupNav();
setupFAQToggle();
setupBookingModal();
setupContactForm();
setDefaultCheckin();

// ---------- RENDER: UNITS ----------
function renderUnits() {
  const grid = document.getElementById("unitGrid");
  grid.innerHTML = UNITS.map(
    (u) => `
    <article class="unit-card">
      <div class="unit-photo" style="background:${u.color}">${u.name}</div>
      <div class="unit-body">
        <h3 class="unit-name">${u.name}</h3>
        <p class="unit-meta">${u.meta}</p>
        <div class="unit-foot">
          <span class="unit-price">KES ${u.price.toLocaleString()} <small>/ night</small></span>
          <button class="btn btn-primary unit-book" data-unit="${u.id}">Book</button>
        </div>
      </div>
    </article>`
  ).join("");

  grid.querySelectorAll("[data-unit]").forEach((btn) => {
    btn.addEventListener("click", () => openBooking(btn.dataset.unit));
  });
}

// ---------- RENDER: FAQ ----------
function renderFAQ() {
  const list = document.getElementById("faqList");
  list.innerHTML = FAQS.map(
    (item, i) => `
    <div class="faq-item" data-i="${i}">
      <button class="faq-q">${item.q}<span class="faq-q-mark">+</span></button>
      <div class="faq-a"><p>${item.a}</p></div>
    </div>`
  ).join("");
}

function setupFAQToggle() {
  document.getElementById("faqList").addEventListener("click", (e) => {
    const q = e.target.closest(".faq-q");
    if (!q) return;
    q.closest(".faq-item").classList.toggle("open");
  });
}

// ---------- NAV ----------
function setupNav() {
  const burger = document.getElementById("navBurger");
  const links = document.getElementById("navLinks");
  burger.addEventListener("click", () => {
    const open = links.style.display === "flex";
    links.style.display = open ? "none" : "flex";
    links.style.flexDirection = "column";
    links.style.position = "absolute";
    links.style.top = "64px";
    links.style.left = "0";
    links.style.right = "0";
    links.style.background = "var(--sand)";
    links.style.padding = "1rem 1.5rem";
    links.style.borderBottom = "1px solid var(--line)";
  });
  document.getElementById("navBookBtn").addEventListener("click", () => openBooking());
  document.getElementById("heroBookBtn").addEventListener("click", () => openBooking());
}

// ---------- BOOKING MODAL ----------
function setupBookingModal() {
  const overlay = document.getElementById("bookingOverlay");
  document.getElementById("closeBooking").addEventListener("click", closeBooking);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closeBooking(); });

  const unitSelect = document.getElementById("fUnit");
  unitSelect.innerHTML = UNITS.map((u) => `<option value="${u.id}">${u.name} — KES ${u.price.toLocaleString()}/night</option>`).join("");

  ["fUnit", "fNights"].forEach((id) => {
    document.getElementById(id).addEventListener("input", updatePriceBreakdown);
  });

  document.getElementById("toPayment").addEventListener("click", goToPayment);
  document.getElementById("sendPrompt").addEventListener("click", sendSTKPush);
  document.getElementById("printInvoice").addEventListener("click", () => window.print());
  document.getElementById("newBooking").addEventListener("click", () => {
    closeBooking();
    setTimeout(() => openBooking(), 200);
  });

  updatePriceBreakdown();
}

function setDefaultCheckin() {
  const input = document.getElementById("fCheckin");
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  input.value = tomorrow.toISOString().slice(0, 10);
  input.min = new Date().toISOString().slice(0, 10);
  input.addEventListener("input", updatePriceBreakdown);
}

function openBooking(unitId) {
  if (unitId) document.getElementById("fUnit").value = unitId;
  document.getElementById("bookingOverlay").classList.add("open");
  document.body.style.overflow = "hidden";
  showStep("stepDetails");
  updatePriceBreakdown();
}

function closeBooking() {
  document.getElementById("bookingOverlay").classList.remove("open");
  document.body.style.overflow = "";
}

function showStep(stepId) {
  ["stepDetails", "stepPayment", "stepInvoice"].forEach((id) => {
    document.getElementById(id).hidden = id !== stepId;
  });
}

function getSelectedUnit() {
  const id = document.getElementById("fUnit").value;
  return UNITS.find((u) => u.id === id) || UNITS[0];
}

function updatePriceBreakdown() {
  const unit = getSelectedUnit();
  const nights = Math.max(1, parseInt(document.getElementById("fNights").value || "1", 10));
  const subtotal = unit.price * nights;
  const serviceFee = Math.round(subtotal * 0.05);
  const total = subtotal + serviceFee;

  document.getElementById("priceBreakdown").innerHTML = `
    <div class="row"><span>${unit.name} × ${nights} night${nights > 1 ? "s" : ""}</span><span>KES ${subtotal.toLocaleString()}</span></div>
    <div class="row"><span>Service fee (5%)</span><span>KES ${serviceFee.toLocaleString()}</span></div>
    <div class="row total"><span>Total due</span><span>KES ${total.toLocaleString()}</span></div>
  `;
}

function goToPayment() {
  const name = document.getElementById("fName").value.trim();
  const phone = document.getElementById("fPhone").value.trim();
  if (!name || !phone) {
    showToast("Please add your name and phone number.");
    return;
  }
  const unit = getSelectedUnit();
  const nights = Math.max(1, parseInt(document.getElementById("fNights").value || "1", 10));
  const checkin = document.getElementById("fCheckin").value;
  const subtotal = unit.price * nights;
  const serviceFee = Math.round(subtotal * 0.05);
  const total = subtotal + serviceFee;

  currentBooking = { unit, nights, checkin, name, phone, subtotal, serviceFee, total };

  document.getElementById("fMpesa").value = phone;
  document.getElementById("paySummary").innerHTML = `
    <strong>${unit.name}</strong> — ${nights} night${nights > 1 ? "s" : ""} from ${formatDate(checkin)}<br>
    Amount to pay: <strong>KES ${total.toLocaleString()}</strong>
  `;
  showStep("stepPayment");
  document.getElementById("stkStatus").hidden = true;
}

function sendSTKPush() {
  const mpesaNumber = document.getElementById("fMpesa").value.trim();
  if (!mpesaNumber) {
    showToast("Enter the M-Pesa number to send the prompt to.");
    return;
  }
  const btn = document.getElementById("sendPrompt");
  const statusBox = document.getElementById("stkStatus");
  const statusText = document.getElementById("stkStatusText");

  btn.disabled = true;
  btn.textContent = "Sending prompt…";
  statusBox.hidden = false;
  document.getElementById("stkPhone").textContent = mpesaNumber;
  statusText.innerHTML = `Waiting for confirmation on <strong>${mpesaNumber}</strong>…`;

  if (API_BASE) {
    sendSTKPushReal(mpesaNumber, btn, statusText);
  } else {
    sendSTKPushSimulated(btn, statusText);
  }
}

// ---- Local simulation (no backend needed) ----
function sendSTKPushSimulated(btn, statusText) {
  setTimeout(() => {
    statusText.textContent = "Payment confirmed ✓";
    btn.textContent = "Payment confirmed";
    setTimeout(() => {
      generateInvoice(nextInvoiceNumber()); // client-side numbering, demo only
      showStep("stepInvoice");
      btn.disabled = false;
      btn.textContent = "Send payment prompt";
    }, 700);
  }, 2200);
}

// ---- Real backend flow ----
async function sendSTKPushReal(mpesaNumber, btn, statusText) {
  try {
    const res = await fetch(`${API_BASE}/api/mpesa/stk-push`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...currentBooking, phone: mpesaNumber }),
    });
    const { checkoutRequestId, error } = await res.json();
    if (error) throw new Error(error);

    // Poll every 2s for up to ~60s for Safaricom's confirmation.
    let attempts = 0;
    const poll = setInterval(async () => {
      attempts++;
      const statusRes = await fetch(`${API_BASE}/api/mpesa/status/${checkoutRequestId}`);
      const booking = await statusRes.json();

      if (booking.status === "paid") {
        clearInterval(poll);
        statusText.textContent = "Payment confirmed ✓";
        btn.textContent = "Payment confirmed";
        generateInvoice(booking.invoiceNumber); // server-issued, authoritative
        showStep("stepInvoice");
        btn.disabled = false;
        btn.textContent = "Send payment prompt";
      } else if (booking.status === "failed") {
        clearInterval(poll);
        statusText.textContent = `Payment failed: ${booking.failReason || "cancelled"}`;
        btn.disabled = false;
        btn.textContent = "Send payment prompt";
      } else if (attempts > 30) {
        clearInterval(poll);
        statusText.textContent = "Still waiting — check the phone and try again if needed.";
        btn.disabled = false;
        btn.textContent = "Send payment prompt";
      }
    }, 2000);
  } catch (err) {
    statusText.textContent = `Couldn't reach the payment server: ${err.message}`;
    btn.disabled = false;
    btn.textContent = "Send payment prompt";
  }
}

// ---------- INVOICE ----------
function nextInvoiceNumber() {
  const year = new Date().getFullYear();
  const key = `nyash_invoice_seq_${year}`;
  const seq = parseInt(localStorage.getItem(key) || "100", 10) + 1;
  localStorage.setItem(key, String(seq));
  return `NH-${year}-${String(seq).padStart(4, "0")}`;
}

function generateInvoice(invoiceNo) {
  const b = currentBooking;
  const issued = new Date();
  const checkoutDate = new Date(b.checkin);
  checkoutDate.setDate(checkoutDate.getDate() + b.nights);

  document.getElementById("invoice").innerHTML = `
    <div class="invoice-head">
      <div>
        <div class="invoice-brand">Nyash Houses</div>
        <p style="margin-top:0.3rem;font-size:0.82rem;">Kilimani, Nairobi &middot; stay@nyashhouses.co.ke</p>
      </div>
      <div class="invoice-num">
        Invoice
        <strong>${invoiceNo}</strong>
        ${issued.toLocaleDateString("en-KE", { year: "numeric", month: "short", day: "numeric" })}
      </div>
    </div>
    <div class="invoice-rows">
      <div class="row"><span>Billed to</span><span>${b.name} &middot; ${b.phone}</span></div>
      <div class="row"><span>Unit</span><span>${b.unit.name}</span></div>
      <div class="row"><span>Check-in</span><span>${formatDate(b.checkin)}</span></div>
      <div class="row"><span>Check-out</span><span>${formatDate(checkoutDate.toISOString().slice(0,10))}</span></div>
      <div class="row"><span>Nightly rate × nights</span><span>KES ${b.unit.price.toLocaleString()} × ${b.nights}</span></div>
      <div class="row"><span>Subtotal</span><span>KES ${b.subtotal.toLocaleString()}</span></div>
      <div class="row"><span>Service fee</span><span>KES ${b.serviceFee.toLocaleString()}</span></div>
    </div>
    <div class="invoice-total"><span>Total paid</span><span>KES ${b.total.toLocaleString()}</span></div>
    <span class="invoice-status">Paid via M-Pesa</span>
  `;
}

// ---------- CONTACT FORM ----------
function setupContactForm() {
  const form = document.getElementById("contactForm");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    document.getElementById("contactNote").textContent = "Thanks — this is a demo form, so nothing was actually sent, but this is where a real submission confirmation appears.";
    form.reset();
    showToast("Message noted (demo mode).");
  });
}

// ---------- UTIL ----------
function formatDate(isoString) {
  const d = new Date(isoString);
  return d.toLocaleDateString("en-KE", { weekday: "short", day: "numeric", month: "short" });
}

let toastTimer;
function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}
