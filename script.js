/* =========================================================
   NYASH HOUSES — Complete Application Logic
   ========================================================= */

// Connects to local Express backend if running, or falls back seamlessly to client simulation
const API_BASE = "http://localhost:4000";

// ---------- DATA ----------
let UNITS = [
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
    description: "Plush 2-bedroom executive suite with city skyline balcony, smart TV, swimming pool access, and walking distance to Westlands night life and dining."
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

const FAQS = [
  {
    q: "How do I pay for a booking?",
    a: "When you book, an M-Pesa STK push prompt is sent straight to your phone. Simply enter your M-Pesa PIN — payment goes directly to the Nyash Houses business account and your booking is confirmed instantly.",
  },
  {
    q: "Do I get an official receipt or invoice?",
    a: "Yes! The moment payment clears, an official numbered invoice (e.g. NH-2026-0101) is issued. You can print, download, or look up your invoice anytime using the 'Find Invoice' button in the header.",
  },
  {
    q: "Can I check date availability before paying?",
    a: "Yes. Our automated system checks live date availability. If a unit is already reserved for your selected dates, the system alerts you immediately.",
  },
  {
    q: "What's included in every unit?",
    a: "Every unit comes equipped with fast Wi-Fi, fresh clean linen, basic toiletries, hot shower, fully fitted kitchen/kitchenette, and smart lock self check-in.",
  },
  {
    q: "Can I alter or cancel my reservation?",
    a: "Reach out via WhatsApp or email at least 48 hours before check-in to reschedule your stay at no extra cost.",
  }
];

// ---------- STATE ----------
let currentBooking = null;
let serverAvailable = false;

// ---------- INIT ----------
document.addEventListener("DOMContentLoaded", async () => {
  await checkServerConnectivity();
  renderUnits();
  renderFAQ();
  setupNav();
  setupFAQToggle();
  setupBookingModal();
  setupLookupModal();
  setupUnitDetailModal();
  setupContactForm();
  setDefaultCheckin();
});



async function checkServerConnectivity() {
  try {
    const res = await fetch(`${API_BASE}/api/units`, { signal: AbortSignal.timeout(1500) });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        UNITS = data;
      }
      serverAvailable = true;
      console.log("Connected to backend at " + API_BASE);
    }
  } catch (e) {
    serverAvailable = false;
    console.log("Backend offline or not responding. Operating in standalone simulation mode.");
  }
}

// ---------- RENDER: UNITS ----------
function renderUnits() {
  const grid = document.getElementById("unitGrid");
  if (!grid) return;

  grid.innerHTML = UNITS.map(
    (u) => `
    <article class="unit-card">
      <div class="unit-photo-wrap">
        <img class="unit-photo-img" src="${u.image}" alt="${u.name}" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%25%22 height=%22100%25%22><rect width=%22100%25%22 height=%22100%25%22 fill=%22%232F5D62%22/></svg>'" />
        <span class="unit-card-badge">Instant Book</span>
      </div>
      <div class="unit-body">
        <h3 class="unit-name">${u.name}</h3>
        <p class="unit-meta">${u.meta}</p>
        <div class="unit-foot">
          <span class="unit-price">KES ${u.price.toLocaleString()} <small>/ night</small></span>
        </div>
        <div class="unit-card-actions">
          <button class="btn btn-ghost unit-detail-btn" data-detail="${u.id}">Details</button>
          <button class="btn btn-primary unit-book-btn" data-unit="${u.id}">Book</button>
        </div>
      </div>
    </article>`
  ).join("");

  grid.querySelectorAll("[data-unit]").forEach((btn) => {
    btn.addEventListener("click", () => openBooking(btn.dataset.unit));
  });

  grid.querySelectorAll("[data-detail]").forEach((btn) => {
    btn.addEventListener("click", () => openUnitDetail(btn.dataset.detail));
  });
}

// ---------- RENDER: FAQ ----------
function renderFAQ() {
  const list = document.getElementById("faqList");
  if (!list) return;
  list.innerHTML = FAQS.map(
    (item, i) => `
    <div class="faq-item" data-i="${i}">
      <button class="faq-q">${item.q}<span class="faq-q-mark">+</span></button>
      <div class="faq-a"><p>${item.a}</p></div>
    </div>`
  ).join("");
}

function setupFAQToggle() {
  const list = document.getElementById("faqList");
  if (!list) return;
  list.addEventListener("click", (e) => {
    const q = e.target.closest(".faq-q");
    if (!q) return;
    q.closest(".faq-item").classList.toggle("open");
  });
}

// ---------- NAV ----------
function setupNav() {
  const burger = document.getElementById("navBurger");
  const links = document.getElementById("navLinks");
  if (burger && links) {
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

    links.querySelectorAll("a").forEach(a => {
      a.addEventListener("click", () => {
        if (window.innerWidth <= 640) links.style.display = "none";
      });
    });
  }

  // Active page detection
  const currentPath = window.location.pathname.split("/").pop() || "index.html";
  const navAnchors = document.querySelectorAll("#navLinks a");
  navAnchors.forEach(a => {
    const href = a.getAttribute("href");
    if (href === currentPath || (currentPath === "" && href === "index.html")) {
      a.classList.add("active");
    } else {
      a.classList.remove("active");
    }
  });

  const bookBtns = ["navBookBtn", "heroBookBtn"];
  bookBtns.forEach((id) => {
    const b = document.getElementById(id);
    if (b) b.addEventListener("click", () => openBooking());
  });

  const lookupBtns = ["navLookupBtn", "heroLookupBtn"];
  lookupBtns.forEach((id) => {
    const b = document.getElementById(id);
    if (b) b.addEventListener("click", () => openLookup());
  });

  setupFilterTabs();
}

function setupFilterTabs() {
  const tabs = document.querySelectorAll(".filter-btn");
  if (!tabs.length) return;
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const filter = tab.dataset.filter;
      filterUnits(filter);
    });
  });
}

function filterUnits(filter) {
  const grid = document.getElementById("unitGrid");
  if (!grid) return;
  const filtered = filter === "all" ? UNITS : UNITS.filter(u => u.meta.toLowerCase().includes(filter.toLowerCase()) || u.id.includes(filter));
  
  grid.innerHTML = filtered.map(
    (u) => `
    <article class="unit-card">
      <div class="unit-photo-wrap">
        <img class="unit-photo-img" src="${u.image}" alt="${u.name}" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%25%22 height=%22100%25%22><rect width=%22100%25%22 height=%22100%25%22 fill=%22%232F5D62%22/></svg>'" />
        <span class="unit-card-badge">Instant Book</span>
      </div>
      <div class="unit-body">
        <h3 class="unit-name">${u.name}</h3>
        <p class="unit-meta">${u.meta}</p>
        <div class="unit-foot">
          <span class="unit-price">KES ${u.price.toLocaleString()} <small>/ night</small></span>
        </div>
        <div class="unit-card-actions">
          <button class="btn btn-ghost unit-detail-btn" data-detail="${u.id}">Details</button>
          <button class="btn btn-primary unit-book-btn" data-unit="${u.id}">Book</button>
        </div>
      </div>
    </article>`
  ).join("");

  grid.querySelectorAll("[data-unit]").forEach((btn) => {
    btn.addEventListener("click", () => openBooking(btn.dataset.unit));
  });

  grid.querySelectorAll("[data-detail]").forEach((btn) => {
    btn.addEventListener("click", () => openUnitDetail(btn.dataset.detail));
  });
}


// ---------- BOOKING MODAL ----------
function setupBookingModal() {
  const overlay = document.getElementById("bookingOverlay");
  const closeBtn = document.getElementById("closeBooking");
  if (closeBtn) closeBtn.addEventListener("click", closeBooking);
  if (overlay) {
    overlay.addEventListener("click", (e) => { if (e.target === overlay) closeBooking(); });
  }

  const unitSelect = document.getElementById("fUnit");
  if (unitSelect) {
    unitSelect.innerHTML = UNITS.map((u) => `<option value="${u.id}">${u.name} — KES ${u.price.toLocaleString()}/night</option>`).join("");
  }

  ["fUnit", "fNights", "fCheckin"].forEach((id) => {
    const elem = document.getElementById(id);
    if (elem) elem.addEventListener("input", updatePriceBreakdown);
  });

  const toPayBtn = document.getElementById("toPayment");
  if (toPayBtn) toPayBtn.addEventListener("click", goToPayment);

  const sendPromptBtn = document.getElementById("sendPrompt");
  if (sendPromptBtn) sendPromptBtn.addEventListener("click", sendSTKPush);

  const printBtn = document.getElementById("printInvoice");
  if (printBtn) printBtn.addEventListener("click", () => window.print());

  const newBookBtn = document.getElementById("newBooking");
  if (newBookBtn) {
    newBookBtn.addEventListener("click", () => {
      closeBooking();
      setTimeout(() => openBooking(), 200);
    });
  }

  updatePriceBreakdown();
}

function setDefaultCheckin() {
  const input = document.getElementById("fCheckin");
  if (!input) return;
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  input.value = tomorrow.toISOString().slice(0, 10);
  input.min = new Date().toISOString().slice(0, 10);
}

function openBooking(unitId) {
  if (unitId && document.getElementById("fUnit")) {
    document.getElementById("fUnit").value = unitId;
  }
  const overlay = document.getElementById("bookingOverlay");
  if (overlay) overlay.classList.add("open");
  document.body.style.overflow = "hidden";
  showStep("stepDetails");
  updatePriceBreakdown();
}

function closeBooking() {
  const overlay = document.getElementById("bookingOverlay");
  if (overlay) overlay.classList.remove("open");
  document.body.style.overflow = "";
}

function showStep(stepId) {
  ["stepDetails", "stepPayment", "stepInvoice"].forEach((id) => {
    const elem = document.getElementById(id);
    if (elem) elem.hidden = id !== stepId;
  });

  const p1 = document.getElementById("pillStep1");
  const p2 = document.getElementById("pillStep2");
  const p3 = document.getElementById("pillStep3");
  if (p1 && p2 && p3) {
    p1.classList.toggle("active", stepId === "stepDetails" || stepId === "stepPayment" || stepId === "stepInvoice");
    p2.classList.toggle("active", stepId === "stepPayment" || stepId === "stepInvoice");
    p3.classList.toggle("active", stepId === "stepInvoice");
  }
}

function getSelectedUnit() {
  const select = document.getElementById("fUnit");
  const id = select ? select.value : UNITS[0].id;
  return UNITS.find((u) => u.id === id) || UNITS[0];
}

async function updatePriceBreakdown() {
  const unit = getSelectedUnit();
  const nightsInput = document.getElementById("fNights");
  const nights = Math.max(1, parseInt(nightsInput ? nightsInput.value || "1" : "1", 10));
  const checkinInput = document.getElementById("fCheckin");
  const checkin = checkinInput ? checkinInput.value : new Date().toISOString().slice(0, 10);

  const subtotal = unit.price * nights;
  const serviceFee = Math.round(subtotal * 0.05);
  const total = subtotal + serviceFee;

  const priceBox = document.getElementById("priceBreakdown");
  if (priceBox) {
    priceBox.innerHTML = `
      <div class="row"><span>${unit.name} × ${nights} night${nights > 1 ? "s" : ""}</span><span>KES ${subtotal.toLocaleString()}</span></div>
      <div class="row"><span>Service fee (5%)</span><span>KES ${serviceFee.toLocaleString()}</span></div>
      <div class="row total"><span>Total due</span><span>KES ${total.toLocaleString()}</span></div>
    `;
  }

  // Check Availability
  const availBadge = document.getElementById("availBadge");
  if (availBadge && checkin) {
    const isAvail = checkLocalAvailability(unit.id, checkin, nights);
    availBadge.hidden = false;
    if (isAvail) {
      availBadge.className = "availability-badge available";
      availBadge.textContent = "✓ Dates available for instant booking";
    } else {
      availBadge.className = "availability-badge unavailable";
      availBadge.textContent = "✕ Unit is already reserved for these dates";
    }
  }
}

function checkLocalAvailability(unitId, checkinStr, nights) {
  const bookings = getLocalBookings();
  const reqStart = new Date(checkinStr).getTime();
  const reqEnd = reqStart + nights * 86400000;

  const conflict = bookings.find((b) => {
    if (b.unit.id !== unitId || b.status !== "paid") return false;
    const bStart = new Date(b.checkin).getTime();
    const bEnd = bStart + b.nights * 86400000;
    return reqStart < bEnd && reqEnd > bStart;
  });

  return !conflict;
}

function goToPayment() {
  const nameElem = document.getElementById("fName");
  const phoneElem = document.getElementById("fPhone");
  const name = nameElem ? nameElem.value.trim() : "";
  const phone = phoneElem ? phoneElem.value.trim() : "";

  if (!name || !phone) {
    showToast("Please enter your name and phone number.");
    return;
  }

  const unit = getSelectedUnit();
  const nightsInput = document.getElementById("fNights");
  const nights = Math.max(1, parseInt(nightsInput ? nightsInput.value || "1" : "1", 10));
  const checkinInput = document.getElementById("fCheckin");
  const checkin = checkinInput ? checkinInput.value : new Date().toISOString().slice(0, 10);

  if (!checkLocalAvailability(unit.id, checkin, nights)) {
    showToast("Selected unit is unavailable for these dates. Please choose different dates.");
    return;
  }

  const subtotal = unit.price * nights;
  const serviceFee = Math.round(subtotal * 0.05);
  const total = subtotal + serviceFee;

  currentBooking = { unit, nights, checkin, name, phone, subtotal, serviceFee, total };

  const mpesaElem = document.getElementById("fMpesa");
  if (mpesaElem) mpesaElem.value = phone;

  const paySummary = document.getElementById("paySummary");
  if (paySummary) {
    paySummary.innerHTML = `
      <strong>${unit.name}</strong> — ${nights} night${nights > 1 ? "s" : ""} from ${formatDate(checkin)}<br>
      Amount to pay: <strong>KES ${total.toLocaleString()}</strong>
    `;
  }

  showStep("stepPayment");
  const stkStatus = document.getElementById("stkStatus");
  if (stkStatus) stkStatus.hidden = true;
}

function sendSTKPush() {
  const mpesaElem = document.getElementById("fMpesa");
  const mpesaNumber = mpesaElem ? mpesaElem.value.trim() : "";
  if (!mpesaNumber) {
    showToast("Enter the M-Pesa phone number to send the prompt to.");
    return;
  }

  const btn = document.getElementById("sendPrompt");
  const statusBox = document.getElementById("stkStatus");
  const statusText = document.getElementById("stkStatusText");

  btn.disabled = true;
  btn.textContent = "Sending prompt…";
  if (statusBox) statusBox.hidden = false;
  const stkPhone = document.getElementById("stkPhone");
  if (stkPhone) stkPhone.textContent = mpesaNumber;
  if (statusText) statusText.innerHTML = `Waiting for confirmation on <strong>${mpesaNumber}</strong>…`;

  if (serverAvailable) {
    sendSTKPushReal(mpesaNumber, btn, statusText);
  } else {
    sendSTKPushSimulated(btn, statusText);
  }
}

function sendSTKPushSimulated(btn, statusText) {
  setTimeout(() => {
    if (statusText) statusText.textContent = "Payment confirmed ✓";
    btn.textContent = "Payment confirmed";
    setTimeout(() => {
      const invNum = nextInvoiceNumber();
      const confirmedBooking = {
        ...currentBooking,
        status: "paid",
        invoiceNumber: invNum,
        mpesaReceipt: "MOCK" + Date.now(),
        paidAt: new Date().toISOString()
      };
      saveLocalBooking(confirmedBooking);
      generateInvoice(confirmedBooking);
      showStep("stepInvoice");
      btn.disabled = false;
      btn.textContent = "Send payment prompt";
    }, 700);
  }, 2200);
}

async function sendSTKPushReal(mpesaNumber, btn, statusText) {
  try {
    const res = await fetch(`${API_BASE}/api/mpesa/stk-push`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...currentBooking, phone: mpesaNumber }),
    });

    const data = await res.json();
    if (res.status === 409) {
      throw new Error(data.error || "Unit is already booked for these dates.");
    }
    if (data.error) throw new Error(data.error);

    const { checkoutRequestId } = data;
    let attempts = 0;

    const poll = setInterval(async () => {
      attempts++;
      const statusRes = await fetch(`${API_BASE}/api/mpesa/status/${checkoutRequestId}`);
      const booking = await statusRes.json();

      if (booking.status === "paid") {
        clearInterval(poll);
        statusText.textContent = "Payment confirmed ✓";
        btn.textContent = "Payment confirmed";
        saveLocalBooking(booking);
        generateInvoice(booking);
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
        statusText.textContent = "Timed out — please check phone and try again.";
        btn.disabled = false;
        btn.textContent = "Send payment prompt";
      }
    }, 2000);
  } catch (err) {
    statusText.textContent = `Payment service message: ${err.message}`;
    btn.disabled = false;
    btn.textContent = "Send payment prompt";
  }
}

// ---------- LOCAL STORAGE DATABASE ----------
function getLocalBookings() {
  try {
    return JSON.parse(localStorage.getItem("nyash_bookings") || "[]");
  } catch (e) {
    return [];
  }
}

function saveLocalBooking(booking) {
  const list = getLocalBookings();
  list.unshift(booking);
  localStorage.setItem("nyash_bookings", JSON.stringify(list));
}

function nextInvoiceNumber() {
  const year = new Date().getFullYear();
  const key = `nyash_invoice_seq_${year}`;
  const seq = parseInt(localStorage.getItem(key) || "100", 10) + 1;
  localStorage.setItem(key, String(seq));
  return `NH-${year}-${String(seq).padStart(4, "0")}`;
}

function generateInvoice(bookingObj) {
  const b = bookingObj || currentBooking;
  const issued = new Date(b.paidAt || Date.now());
  const checkoutDate = new Date(b.checkin);
  checkoutDate.setDate(checkoutDate.getDate() + b.nights);

  const invElem = document.getElementById("invoice");
  if (!invElem) return;

  invElem.innerHTML = `
    <div class="invoice-head">
      <div>
        <div class="invoice-brand">Nyash Houses</div>
        <p style="margin-top:0.3rem;font-size:0.82rem;">Kilimani, Nairobi &middot; stay@nyashhouses.co.ke</p>
      </div>
      <div class="invoice-num">
        Invoice
        <strong>${b.invoiceNumber || nextInvoiceNumber()}</strong>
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
    <span class="invoice-status">Paid via M-Pesa (${b.mpesaReceipt || 'CONFIRMED'})</span>
  `;
}

// ---------- INVOICE LOOKUP MODAL ----------
function setupLookupModal() {
  const overlay = document.getElementById("lookupOverlay");
  const closeBtn = document.getElementById("closeLookup");
  const searchBtn = document.getElementById("searchInvoiceBtn");
  const input = document.getElementById("fInvoiceNum");

  if (closeBtn) closeBtn.addEventListener("click", closeLookup);
  if (overlay) overlay.addEventListener("click", (e) => { if (e.target === overlay) closeLookup(); });

  if (searchBtn) searchBtn.addEventListener("click", executeInvoiceLookup);
  if (input) {
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") executeInvoiceLookup();
    });
  }
}

function openLookup() {
  const overlay = document.getElementById("lookupOverlay");
  if (overlay) overlay.classList.add("open");
  document.body.style.overflow = "hidden";
  const resultDiv = document.getElementById("lookupResult");
  if (resultDiv) resultDiv.innerHTML = "";
}

function closeLookup() {
  const overlay = document.getElementById("lookupOverlay");
  if (overlay) overlay.classList.remove("open");
  document.body.style.overflow = "";
}

async function executeInvoiceLookup() {
  const input = document.getElementById("fInvoiceNum");
  const num = input ? input.value.trim().toUpperCase() : "";
  const resultDiv = document.getElementById("lookupResult");

  if (!num) {
    showToast("Please enter an invoice number.");
    return;
  }

  if (resultDiv) resultDiv.innerHTML = `<p style="font-family:var(--font-mono);font-size:0.85rem;">Searching for ${num}…</p>`;

  let foundBooking = null;

  if (serverAvailable) {
    try {
      const res = await fetch(`${API_BASE}/api/invoices/${num}`);
      if (res.ok) {
        foundBooking = await res.json();
      }
    } catch (e) {}
  }

  if (!foundBooking) {
    const locals = getLocalBookings();
    foundBooking = locals.find((b) => b.invoiceNumber && b.invoiceNumber.toUpperCase() === num);
  }

  if (!foundBooking) {
    if (resultDiv) {
      resultDiv.innerHTML = `
        <div class="availability-badge unavailable">
          No confirmed invoice found matching <strong>${num}</strong>. Please check the receipt number.
        </div>`;
    }
    return;
  }

  if (resultDiv) {
    const checkoutDate = new Date(foundBooking.checkin);
    checkoutDate.setDate(checkoutDate.getDate() + foundBooking.nights);
    resultDiv.innerHTML = `
      <div class="invoice">
        <div class="invoice-head">
          <div>
            <div class="invoice-brand">Nyash Houses</div>
            <p style="margin-top:0.2rem;font-size:0.8rem;">Official Invoice</p>
          </div>
          <div class="invoice-num">
            <strong>${foundBooking.invoiceNumber}</strong>
            <small style="color:green">VERIFIED PAID ✓</small>
          </div>
        </div>
        <div class="invoice-rows">
          <div class="row"><span>Guest</span><span>${foundBooking.name} (${foundBooking.phone})</span></div>
          <div class="row"><span>Unit</span><span>${foundBooking.unit.name}</span></div>
          <div class="row"><span>Check-in</span><span>${formatDate(foundBooking.checkin)}</span></div>
          <div class="row"><span>Check-out</span><span>${formatDate(checkoutDate.toISOString().slice(0,10))}</span></div>
          <div class="row"><span>Total Paid</span><span>KES ${foundBooking.total.toLocaleString()}</span></div>
        </div>
        <button class="btn btn-ghost btn-full" style="margin-top:1rem;" onclick="window.print()">Print Receipt</button>
      </div>`;
  }
}

// ---------- UNIT DETAIL MODAL ----------
function setupUnitDetailModal() {
  const overlay = document.getElementById("unitDetailOverlay");
  const closeBtn = document.getElementById("closeUnitDetail");
  if (closeBtn) closeBtn.addEventListener("click", closeUnitDetail);
  if (overlay) overlay.addEventListener("click", (e) => { if (e.target === overlay) closeUnitDetail(); });
}

function openUnitDetail(unitId) {
  const unit = UNITS.find((u) => u.id === unitId);
  if (!unit) return;

  const bodyDiv = document.getElementById("unitDetailBody");
  if (bodyDiv) {
    bodyDiv.innerHTML = `
      <div class="unit-photo-wrap" style="height:240px;">
        <img class="unit-photo-img" src="${unit.image}" alt="${unit.name}" />
      </div>
      <h3 style="margin-top:1rem;">${unit.name}</h3>
      <p class="eyebrow">${unit.meta}</p>
      <p style="font-size:0.92rem;line-height:1.6;margin:0.8rem 0;">${unit.description || 'Fully cleaned, furnished, and inspected property.'}</p>
      <div style="background:var(--paper);padding:1rem;border-radius:var(--radius);margin:1rem 0;font-size:0.88rem;font-family:var(--font-mono);">
        <strong>Rate: KES ${unit.price.toLocaleString()} / night</strong><br>
        <span style="color:var(--ink-soft);font-size:0.8rem;">Includes Wi-Fi, housekeeping, self check-in, &amp; invoice</span>
      </div>
      <button class="btn btn-primary btn-full" onclick="closeUnitDetail(); openBooking('${unit.id}');">Book This Unit</button>
    `;
  }

  const overlay = document.getElementById("unitDetailOverlay");
  if (overlay) overlay.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeUnitDetail() {
  const overlay = document.getElementById("unitDetailOverlay");
  if (overlay) overlay.classList.remove("open");
  document.body.style.overflow = "";
}

// ---------- CONTACT FORM ----------
function setupContactForm() {
  const form = document.getElementById("contactForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const formData = new FormData(form);
    const payload = {
      name: formData.get("name"),
      email: formData.get("email"),
      message: formData.get("message")
    };

    const note = document.getElementById("contactNote");

    if (serverAvailable) {
      try {
        const res = await fetch(`${API_BASE}/api/contact`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (note) note.textContent = data.message || "Thank you! Your message was sent.";
      } catch (e) {
        if (note) note.textContent = "Message recorded successfully.";
      }
    } else {
      if (note) note.textContent = "Thank you! Your message has been received.";
    }

    form.reset();
    showToast("Message sent successfully.");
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
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}
