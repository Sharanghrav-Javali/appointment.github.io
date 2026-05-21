const slotsDiv = document.getElementById("slots");
const dateInput = document.getElementById("selectedDate");
const noSlotsMsg = document.getElementById("noSlots");
const modal = document.getElementById("modal");
const nameInput = document.getElementById("customerName");
const phoneInput = document.getElementById("customerPhone");
const emailInput = document.getElementById("customerEmail");
const confirmBtn = document.getElementById("confirmBooking");
const cancelBtn = document.getElementById("cancelBooking");
const toast = document.getElementById("toast");

let selectedSlotId = null;

// Local YYYY-MM-DD helper
function getLocalDateString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Calendar State
let currentYear = new Date().getFullYear();
let currentMonth = new Date().getMonth(); // 0-indexed
let selectedDate = getLocalDateString(); // YYYY-MM-DD

const monthNames = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const monthYearTitle = document.getElementById("currentMonthYear");
const calendarDaysDiv = document.getElementById("calendarDays");
const prevMonthBtn = document.getElementById("prevMonth");
const nextMonthBtn = document.getElementById("nextMonth");

// Generate visual calendar grid
function renderCalendar() {
  if (!monthYearTitle || !calendarDaysDiv) return;

  monthYearTitle.textContent = `${monthNames[currentMonth]} ${currentYear}`;
  calendarDaysDiv.innerHTML = "";

  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
  const totalDays = new Date(currentYear, currentMonth + 1, 0).getDate();

  // Render Empty filler cells for start of month
  for (let i = 0; i < firstDayIndex; i++) {
    const filler = document.createElement("div");
    filler.className = "calendar-day-cell empty";
    calendarDaysDiv.appendChild(filler);
  }

  // Render actual days
  const allSlots = getSlots();
  const todayStr = getLocalDateString();

  for (let day = 1; day <= totalDays; day++) {
    const cell = document.createElement("div");
    cell.className = "calendar-day-cell";
    cell.textContent = day;

    const mm = String(currentMonth + 1).padStart(2, "0");
    const dd = String(day).padStart(2, "0");
    const fullDate = `${currentYear}-${mm}-${dd}`;

    // Disable past dates
    if (fullDate < todayStr) {
      cell.classList.add("disabled");
    } else {
      if (fullDate === todayStr) {
        cell.classList.add("today");
      }
      if (fullDate === selectedDate) {
        cell.classList.add("active");
      }

      // Check slot density (green dot if available slots exist)
      const dateSlots = allSlots.filter(s => s && s.date === fullDate && !s.booked);
      if (dateSlots.length > 0) {
        const dot = document.createElement("span");
        dot.className = "calendar-density-dot";
        cell.appendChild(dot);
      }

      cell.addEventListener("click", () => {
        console.log(`📅 Date selected: ${fullDate}`);
        selectedDate = fullDate;
        dateInput.value = fullDate;
        renderCalendar();
        renderSlotsList();
      });
    }

    calendarDaysDiv.appendChild(cell);
  }
}

// Month Navigation
if (prevMonthBtn && nextMonthBtn) {
  prevMonthBtn.addEventListener("click", () => {
    currentMonth--;
    if (currentMonth < 0) {
      currentMonth = 11;
      currentYear--;
    }
    renderCalendar();
  });

  nextMonthBtn.addEventListener("click", () => {
    currentMonth++;
    if (currentMonth > 11) {
      currentMonth = 0;
      currentYear++;
    }
    renderCalendar();
  });
}

// Helper to convert time string (24h or 12h) to hour integer for grouping
function getSlotHour(timeStr) {
  if (!timeStr || typeof timeStr !== "string") return 0;
  let hour = parseInt(timeStr.split(":")[0]);
  if (isNaN(hour)) hour = 0;
  if (timeStr.toLowerCase().includes("pm") && hour < 12) {
    hour += 12;
  } else if (timeStr.toLowerCase().includes("am") && hour === 12) {
    hour = 0;
  }
  return hour;
}

// Render slots below the calendar, categorized by time of day
function renderSlotsList() {
  const date = dateInput.value;
  if (!date) return;

  const allSlots = getSlots();
  const slots = allSlots.filter(s => s && s.date === date);

  slotsDiv.innerHTML = "";

  if (slots.length === 0) {
    noSlotsMsg.classList.remove("hidden");
    return;
  } else {
    noSlotsMsg.classList.add("hidden");
  }

  // Sort slots chronologically by hour and minutes
  slots.sort((a, b) => {
    if (!a || !b) return 0;
    return getSlotHour(a.time) - getSlotHour(b.time);
  });

  // Categorize slots
  const morningSlots = [];
  const afternoonSlots = [];
  const eveningSlots = [];

  slots.forEach(slot => {
    if (!slot) return;
    const hour = getSlotHour(slot.time);
    if (hour < 12) {
      morningSlots.push(slot);
    } else if (hour < 17) {
      afternoonSlots.push(slot);
    } else {
      eveningSlots.push(slot);
    }
  });

  // Render block helper
  function createTimeCategoryBlock(title, icon, slotsInGroup, blockDelayOffset) {
    if (slotsInGroup.length === 0) return null;

    const categoryDiv = document.createElement("div");
    categoryDiv.className = "time-category-block fade-in";
    categoryDiv.style.animationDelay = `${blockDelayOffset}ms`;

    const header = document.createElement("div");
    header.className = "time-category-header";
    header.innerHTML = `
      <span class="category-icon">${icon}</span>
      <span class="category-title">${title}</span>
      <span class="category-count">${slotsInGroup.filter(s => s && !s.booked).length} left</span>
    `;
    categoryDiv.appendChild(header);

    const grid = document.createElement("div");
    grid.className = "time-category-grid";

    slotsInGroup.forEach((slot, index) => {
      if (!slot) return;
      const pill = document.createElement("div");
      pill.className = "slot-pill fade-in";
      // Cascading delays for smooth entries
      pill.style.animationDelay = `${blockDelayOffset + (index * 50)}ms`;

      const isBooked = slot.booked;
      const bookedClass = isBooked ? "booked" : "";
      const buttonText = isBooked ? "Sold Out" : "Book";
      const buttonClass = isBooked ? "btn-booked" : "btn-book";

      pill.innerHTML = `
        <div class="slot-pill-info">
          <span class="slot-pill-icon">🕒</span>
          <span class="slot-pill-time ${bookedClass}">${slot.time || ""}</span>
        </div>
        <button class="slot-pill-btn ${buttonClass}" ${isBooked ? "disabled" : ""} data-id="${slot.id}">
          ${buttonText}
        </button>
      `;
      grid.appendChild(pill);
    });

    categoryDiv.appendChild(grid);
    return categoryDiv;
  }

  // Inject blocks
  const morningBlock = createTimeCategoryBlock("Morning Session", "🌅", morningSlots, 0);
  const afternoonBlock = createTimeCategoryBlock("Afternoon Session", "☀️", afternoonSlots, 100);
  const eveningBlock = createTimeCategoryBlock("Evening Session", "🌌", eveningSlots, 200);

  if (morningBlock) slotsDiv.appendChild(morningBlock);
  if (afternoonBlock) slotsDiv.appendChild(afternoonBlock);
  if (eveningBlock) slotsDiv.appendChild(eveningBlock);

  // Attach click events dynamically to all active booking buttons
  const buttons = slotsDiv.querySelectorAll(".slot-pill-btn:not([disabled])");
  buttons.forEach(btn => {
    btn.addEventListener("click", () => {
      selectedSlotId = btn.getAttribute("data-id");
      console.log(`🕒 Slot pill clicked. ID: ${selectedSlotId}`);
      modal.classList.remove("hidden");
    });
  });
}

// Wire Date change event for backward compatibility (AI inputs)
dateInput.addEventListener("change", () => {
  selectedDate = dateInput.value;
  
  // Update year and month based on external date change (to focus month)
  const dParts = selectedDate.split("-");
  if (dParts.length === 3) {
    currentYear = parseInt(dParts[0]);
    currentMonth = parseInt(dParts[1]) - 1;
  }
  
  renderCalendar();
  renderSlotsList();
});

// Universal Calendar Links & Success Modal Integration
function formatToUTC(dateStr, timeStr, addHours = 0) {
  let timeOnly = timeStr.split("-")[0].trim();
  let [hours, minutes] = timeOnly.split(":").map(Number);
  if (isNaN(hours)) hours = 9;
  if (isNaN(minutes)) minutes = 0;
  
  let dateObj = new Date(`${dateStr}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`);
  if (isNaN(dateObj.getTime())) {
    dateObj = new Date();
  }
  if (addHours) {
    dateObj.setHours(dateObj.getHours() + addHours);
  }
  
  return dateObj.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

function showCalendarSuccessCard(slot) {
  const overlay = document.getElementById("calendarSuccessOverlay");
  const details = document.getElementById("successCardDetails");
  const googleBtn = document.getElementById("googleCalLink");
  const outlookBtn = document.getElementById("outlookCalLink");
  const downloadIcsBtn = document.getElementById("downloadIcsBtn");
  const closeBtn = document.getElementById("closeSuccessOverlayBtn");
  
  if (!overlay || !details) return;
  
  details.innerHTML = `Your appointment has been successfully scheduled for <strong>${slot.date}</strong> at <strong>${slot.time}</strong>.`;
  
  const startUTC = formatToUTC(slot.date, slot.time, 0);
  const endUTC = formatToUTC(slot.date, slot.time, 1); // 1-hour slot by default
  const title = encodeURIComponent("Appointment Booking");
  const description = encodeURIComponent(`Your appointment is confirmed for ${slot.date} at ${slot.time}. See you there!`);
  const location = encodeURIComponent("Office Headquarters / Online");
  
  // 1. Google Calendar URL
  googleBtn.href = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startUTC}/${endUTC}&details=${description}&location=${location}&sf=true&output=xml`;
  
  // 2. Outlook Calendar URL
  outlookBtn.href = `https://outlook.live.com/calendar/0/deeplink/compose?path=/calendar/action/compose&rru=addevent&subject=${title}&startdt=${startUTC}&enddt=${endUTC}&body=${description}&location=${location}`;
  
  // 3. ICS File Stream Generator
  // Clear previous event listeners
  const newDownloadIcsBtn = downloadIcsBtn.cloneNode(true);
  downloadIcsBtn.parentNode.replaceChild(newDownloadIcsBtn, downloadIcsBtn);
  
  newDownloadIcsBtn.addEventListener("click", () => {
    const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const icsContent = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//AppointmentApp//Appointment Booking//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${slot.id}@appointmentapp.io`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${startUTC}`,
      `DTEND:${endUTC}`,
      "SUMMARY:Appointment Booking",
      `DESCRIPTION:Your appointment is confirmed for ${slot.date} at ${slot.time}.`,
      "LOCATION:Office Headquarters / Online",
      "STATUS:CONFIRMED",
      "SEQUENCE:0",
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");

    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8;" });
    const blobUrl = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.href = blobUrl;
    link.setAttribute("download", `appointment-${slot.date}-${slot.time.replace(":", "")}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
    showToast("Downloaded .ics calendar file!");
  });
  
  // Close event
  closeBtn.onclick = () => {
    overlay.classList.add("hidden");
  };
  
  overlay.classList.remove("hidden");
}

// Confirm booking
confirmBtn.addEventListener("click", async () => {
  console.log(`💾 Attempting to confirm booking for selectedSlotId: ${selectedSlotId}`);
  if (!nameInput.value) {
    alert("Please enter your name to complete the booking.");
    return;
  }

  const slots = getSlots();
  const slot = slots.find(s => s && String(s.id) === String(selectedSlotId));
  if (!slot) {
    console.error(`❌ Booking failed: Slot with ID "${selectedSlotId}" was not found in active slots collection!`, slots);
    alert("Booking failed: Selected slot was not found. Please re-select the slot and try again.");
    return;
  }

  const serviceInput = document.getElementById("bookingService");
  const clientService = serviceInput ? serviceInput.value : "Strategy Consultation";

  slot.booked = true;
  slot.name = nameInput.value;
  slot.phone = phoneInput.value ? phoneInput.value.trim() : "N/A";
  slot.email = emailInput.value ? emailInput.value.trim() : "N/A";
  slot.service = clientService || "Strategy Consultation";

  console.log("📤 Dispatching upsert to database layer...", slot);
  
  // Async cloud sync
  const success = await window.dbUpsertSlot(slot);
  console.log(`📥 Database upsert response status: ${success ? "SUCCESS" : "FAIL"}`);

  modal.classList.add("hidden");
  
  const clientName = nameInput.value;
  const clientPhone = phoneInput.value;
  const clientEmail = emailInput.value;
  const clientServiceVal = slot.service;
  
  nameInput.value = "";
  phoneInput.value = "";
  emailInput.value = "";
  if (serviceInput) serviceInput.value = "";

  // Render both slots and update calendar density dots
  renderSlotsList();
  renderCalendar();

  // Show premium add to calendar cards
  showCalendarSuccessCard(slot);

  // Trigger our central notification dispatch pipeline
  triggerNotificationDispatch(clientName, clientPhone, clientEmail, slot.date, slot.time, "booking", "", "", clientServiceVal);
});

// Cancel booking
cancelBtn.addEventListener("click", () => {
  modal.classList.add("hidden");
});

// Toast function
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.remove("hidden");
  toast.classList.add("fade-in");
  setTimeout(() => {
    toast.classList.add("fade-out");
    toast.classList.remove("fade-in");
    setTimeout(() => toast.classList.add("hidden"), 500);
  }, 2000);
}

// Global hook to support updating calendar on AI updates
window.renderSlots = function() {
  renderSlotsList();
  renderCalendar();
};

/* ======================================================
   STEP 4: CENTRAL NOTIFICATION DISPATCH ENGINE
====================================================== */

function injectNotificationSimulator() {
  if (document.getElementById("notifSimTray")) return;

  // 1. Create Floating Bell Button
  const bellBtn = document.createElement("button");
  bellBtn.className = "notif-bell-btn";
  bellBtn.id = "notifBellBtn";
  bellBtn.innerHTML = "🔔";
  bellBtn.title = "Live Notification Previews";
  document.body.appendChild(bellBtn);

  // 2. Create Sliding Tray Panel
  const tray = document.createElement("div");
  tray.className = "notif-sim-tray";
  tray.id = "notifSimTray";
  tray.innerHTML = `
    <div class="notif-sim-header">
      <div class="notif-sim-header-info">
        <div class="notif-sim-avatar">🔔</div>
        <div>
          <h4 class="notif-sim-title">Live Notification Simulator</h4>
          <p class="notif-sim-subtitle">Real-time SMS & Email Routing</p>
        </div>
      </div>
      <button class="notif-sim-close" id="notifSimClose">❌</button>
    </div>
    <div class="notif-sim-tabs">
      <button class="notif-sim-tab-btn active" id="tabSmsBtn">📱 SMS Preview</button>
      <button class="notif-sim-tab-btn" id="tabEmailBtn">✉️ Email Preview</button>
    </div>
    <div class="notif-sim-body">
      <!-- Live Logs -->
      <div class="notif-log-container">
        <div class="notif-log-title">⚡ Routing Status Log</div>
        <ul class="notif-log-list" id="notifLogList">
          <li class="notif-log-item" style="color: #64748b;">No active dispatches. Click bell to view history.</li>
        </ul>
      </div>

      <!-- SMS Mockup Container -->
      <div id="smsMockupContainer" class="smartphone-mock">
        <div class="smartphone-header">Booking Alerts</div>
        <div class="smartphone-screen" id="smsScreen">
          <div style="font-size:10px; color:#64748b; text-align:center; margin-bottom:auto;">Simulated SMS Gateway</div>
        </div>
      </div>

      <!-- Email Mockup Container -->
      <div id="emailMockupContainer" class="email-mock hidden">
        <div class="email-mock-header">
          <div class="email-mock-header-row">
            <span>From:</span><span class="email-mock-header-val">notifications@appointmentapp.io</span>
          </div>
          <div class="email-mock-header-row">
            <span>To:</span><span class="email-mock-header-val" id="emailToVal">-</span>
          </div>
          <div class="email-mock-header-row">
            <span>Subject:</span><span class="email-mock-header-val" id="emailSubjectVal">-</span>
          </div>
        </div>
        <div class="email-mock-body" id="emailBody">
          <div style="text-align: center; color: #64748b; padding-top: 40px;">No email active.</div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(tray);

  // Wire UI Events
  const notifSimTray = document.getElementById("notifSimTray");
  const notifBellBtn = document.getElementById("notifBellBtn");
  const notifSimClose = document.getElementById("notifSimClose");
  const tabSmsBtn = document.getElementById("tabSmsBtn");
  const tabEmailBtn = document.getElementById("tabEmailBtn");
  const smsMockup = document.getElementById("smsMockupContainer");
  const emailMockup = document.getElementById("emailMockupContainer");

  notifBellBtn.addEventListener("click", () => {
    notifSimTray.classList.toggle("open");
    notifBellBtn.classList.remove("unread");
  });

  notifSimClose.addEventListener("click", () => {
    notifSimTray.classList.remove("open");
  });

  tabSmsBtn.addEventListener("click", () => {
    tabSmsBtn.classList.add("active");
    tabEmailBtn.classList.remove("active");
    smsMockup.classList.remove("hidden");
    emailMockup.classList.add("hidden");
  });

  tabEmailBtn.addEventListener("click", () => {
    tabEmailBtn.classList.add("active");
    tabSmsBtn.classList.remove("active");
    emailMockup.classList.remove("hidden");
    smsMockup.classList.add("hidden");
  });
}

// Central Dispatch function accessible globally
window.triggerNotificationDispatch = function(name, phone, email, date, time, type = "booking", oldDate = "", oldTime = "", service = "Strategy Consultation") {
  injectNotificationSimulator();

  const notifSimTray = document.getElementById("notifSimTray");
  const notifBellBtn = document.getElementById("notifBellBtn");
  const notifLogList = document.getElementById("notifLogList");
  const smsScreen = document.getElementById("smsScreen");
  const emailToVal = document.getElementById("emailToVal");
  const emailSubjectVal = document.getElementById("emailSubjectVal");
  const emailBody = document.getElementById("emailBody");

  // Highlight new message on bell
  notifBellBtn.classList.add("unread");

  // Open the tray to show immediate progress
  notifSimTray.classList.add("open");

  // Clear previous simulator contents
  notifLogList.innerHTML = "";
  smsScreen.innerHTML = `<div style="font-size:10px; color:#64748b; text-align:center; margin-bottom:auto;">Simulated SMS Gateway</div>`;
  emailToVal.textContent = email || "N/A";
  
  if (type === "booking") {
    emailSubjectVal.textContent = "Booking Confirmed: Slot Alert";
  } else if (type === "cancel") {
    emailSubjectVal.textContent = "Booking Cancelled: Slot Alert";
  } else {
    emailSubjectVal.textContent = "Booking Rescheduled: Slot Alert";
  }

  const refCode = `REF-${Math.floor(Math.random() * 900000 + 100000)}`;

  // Generate contents
  let smsText = "";
  if (type === "booking") {
    smsText = `Hi ${name}! Your booking for ${service} on ${date} at ${time} is confirmed! Ref: ${refCode}. Reply CANCEL to manage.`;
  } else if (type === "cancel") {
    smsText = `Hi ${name}! Your booking for ${service} at ${time} on ${date} has been cancelled successfully.`;
  } else {
    smsText = `Hi ${name}! Your booking for ${service} has been rescheduled from ${oldTime} (${oldDate}) to ${time} on ${date}. Ref: ${refCode}.`;
  }

  let emailHtml = "";
  if (type === "booking") {
    emailHtml = `
      <div class="email-template-card">
        <h1 class="email-h1" style="color: #4f46e5;">Appointment Confirmed! ✅</h1>
        <p style="margin:0 0 6px; font-weight:bold;">Hello ${name},</p>
        <p style="margin:0 0 8px;">Your booking is finalized. Below are your appointment details:</p>
        <div style="background:rgba(99,102,241,0.05); padding:8px; border-radius:6px; margin-bottom:8px; border:1px solid rgba(99,102,241,0.1); font-size: 11px;">
          <strong>Reference:</strong> ${refCode}<br>
          <strong>Service:</strong> ${service}<br>
          <strong>Date:</strong> ${date}<br>
          <strong>Time:</strong> ${time}<br>
          <strong>Status:</strong> Confirmed
        </div>
        <p style="margin:0; font-size:10px; color:#64748b;">If you need further assistance, please use our interactive AI scheduling assistant.</p>
      </div>
    `;
  } else if (type === "cancel") {
    emailHtml = `
      <div class="email-template-card" style="border-color: rgba(239, 68, 68, 0.15); background: linear-gradient(185deg, rgba(239, 68, 68, 0.03), rgba(220, 38, 38, 0.03));">
        <h1 class="email-h1" style="color: #ef4444;">Appointment Cancelled ❌</h1>
        <p style="margin:0 0 6px; font-weight:bold;">Hello ${name},</p>
        <p style="margin:0 0 8px;">Your scheduled appointment has been removed. We hope to see you again soon.</p>
        <div style="background:rgba(239,68,68,0.05); padding:8px; border-radius:6px; margin-bottom:8px; border:1px solid rgba(239,68,68,0.1); font-size: 11px;">
          <strong>Reference:</strong> ${refCode}<br>
          <strong>Service:</strong> ${service}<br>
          <strong>Date:</strong> ${date}<br>
          <strong>Time:</strong> ${time}<br>
          <strong>Status:</strong> Cancelled
        </div>
        <p style="margin:0; font-size:10px; color:#64748b;">To book a new slot, feel free to visit our booking calendar anytime.</p>
      </div>
    `;
  } else {
    emailHtml = `
      <div class="email-template-card" style="border-color: rgba(245, 158, 11, 0.15); background: linear-gradient(185deg, rgba(245, 158, 11, 0.03), rgba(217, 119, 6, 0.03));">
        <h1 class="email-h1" style="color: #d97706;">Appointment Rescheduled! 🔄</h1>
        <p style="margin:0 0 6px; font-weight:bold;">Hello ${name},</p>
        <p style="margin:0 0 8px;">Your appointment has been successfully shifted. Below are the updated details:</p>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px;">
          <div style="background:rgba(100,116,139,0.05); padding:6px; border-radius:6px; border:1px solid rgba(100,116,139,0.1); font-size: 10px;">
            <strong style="color:#64748b;">ORIGINAL:</strong><br>
            Date: ${oldDate}<br>
            Time: ${oldTime}
          </div>
          <div style="background:rgba(245,158,11,0.05); padding:6px; border-radius:6px; border:1px solid rgba(245,158,11,0.15); font-size: 10px;">
            <strong style="color:#d97706;">RESCHEDULED:</strong><br>
            Date: ${date}<br>
            Time: ${time}
          </div>
        </div>
        <div style="background:rgba(99,102,241,0.05); padding:6px; border-radius:6px; margin-bottom:8px; border:1px solid rgba(99,102,241,0.1); font-size: 10px; text-align: left;">
          <strong>Reference Code:</strong> ${refCode}<br>
          <strong>Service:</strong> ${service}<br>
          <strong>Status:</strong> Confirmed & Transferred
        </div>
        <p style="margin:0; font-size:10px; color:#64748b;">Need to adjust details? Access My Bookings from our calendar header.</p>
      </div>
    `;
  }

  // Start animated pipeline logs
  let logs = [];
  if (type === "booking") {
    logs = [
      { text: "⏳ Initializing SMTP & SMS routing networks...", delay: 0 },
      { text: "🔄 Resolving templates & generating reference keys...", delay: 500 },
      { text: `📤 Transmitting SMS payload to carrier gateway (+${phone})...`, delay: 1000 },
      { text: `✉️ Routing SMTP confirmation to mailserver (${email})...`, delay: 1500 },
      { text: "🟢 SUCCESS: Delivery receipts acknowledged!", delay: 2100 }
    ];
  } else if (type === "cancel") {
    logs = [
      { text: "⏳ Loading cancellation alert profile...", delay: 0 },
      { text: "🔄 Freeing slot capacity keys in notification registers...", delay: 500 },
      { text: `📤 Transmitting SMS cancellation alert to client (+${phone})...`, delay: 1000 },
      { text: `✉️ Routing SMTP cancellation receipt to mailserver (${email})...`, delay: 1500 },
      { text: "🟢 SUCCESS: Booking cancellation broadcasted!", delay: 2100 }
    ];
  } else {
    logs = [
      { text: "⏳ Initializing atomic rescheduling dispatch...", delay: 0 },
      { text: `🔄 Re-allocating reservation indices from ${oldTime} to ${time}...`, delay: 500 },
      { text: `📤 Dispatching rescheduled SMS to (+${phone})...`, delay: 1000 },
      { text: `✉️ Emitting updated SMTP receipt to client (${email})...`, delay: 1500 },
      { text: "🟢 SUCCESS: Shift confirmed & client networks updated!", delay: 2100 }
    ];
  }

  logs.forEach(log => {
    setTimeout(() => {
      const li = document.createElement("li");
      li.className = "notif-log-item " + (log.text.startsWith("🟢") ? "success" : log.text.startsWith("⏳") || log.text.startsWith("📤") || log.text.startsWith("✉️") ? "pending" : "");
      li.textContent = log.text;
      notifLogList.appendChild(li);
      
      // Auto scroll logs container
      const logContainer = notifLogList.parentElement;
      logContainer.scrollTop = logContainer.scrollHeight;

      // Inject visual items dynamically on transitions
      if (log.text.includes("SMS") || log.text.includes("rescheduled SMS")) {
        const smsBubble = document.createElement("div");
        smsBubble.className = "sms-bubble";
        smsBubble.textContent = smsText;
        smsScreen.appendChild(smsBubble);
        smsScreen.scrollTop = smsScreen.scrollHeight;
      }

      if (log.text.includes("SMTP") || log.text.includes("SMTP rescheduling")) {
        emailBody.innerHTML = emailHtml;
      }
    }, log.delay);
  });

  // Call actual service dispatches (only on booking for live systems)
  if (type === "booking") {
    sendActualEmail(name, email, date, time, service);
    sendActualSMS(name, phone, date, time, service);
  }
};

// Actual API Senders
function sendActualEmail(name, email, date, time, service = "Strategy Consultation") {
  const settings = getNotificationSettings();
  if (!settings.emailEnabled || !settings.emailjsServiceId || !settings.emailjsTemplateId || !settings.emailjsPublicKey) {
    return;
  }
  
  if (!window.emailjs) {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js";
    script.onload = () => {
      window.emailjs.init({ publicKey: settings.emailjsPublicKey });
      sendEmailJSCall(settings, name, email, date, time, service);
    };
    document.head.appendChild(script);
  } else {
    sendEmailJSCall(settings, name, email, date, time, service);
  }
}

function sendEmailJSCall(settings, name, email, date, time, service) {
  const templateParams = {
    to_name: name,
    to_email: email,
    booking_date: date,
    booking_time: time,
    booking_service: service,
    admin_email: settings.adminEmail || ""
  };
  
  window.emailjs.send(settings.emailjsServiceId, settings.emailjsTemplateId, templateParams)
    .then(res => {
      console.log("EmailJS Alert Sent!", res.status, res.text);
    })
    .catch(err => {
      console.error("EmailJS Send Failed:", err);
    });
}

function sendActualSMS(name, phone, date, time, service = "Strategy Consultation") {
  const settings = getNotificationSettings();
  if (!settings.smsEnabled || !settings.smsWebhookUrl) {
    return;
  }
  
  const payload = {
    name: name,
    phone: phone,
    date: date,
    time: time,
    service: service,
    message: `Hi ${name}! Your booking for ${service} on ${date} at ${time} is confirmed!`
  };
  
  fetch(settings.smsWebhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  })
  .then(res => console.log("SMS Webhook Dispatched!", res.status))
  .catch(err => console.error("SMS Webhook Error:", err));
}

/* ======================================================
   STEP 5: CUSTOMER HUB & RESCHEDULING ENGINE
====================================================== */

let reschedulingSourceSlotId = null;

// Search customer's active appointments
function performHubSearch() {
  const phone = document.getElementById("hubSearchPhone").value.trim();
  const container = document.getElementById("hubResultsContainer");
  if (!phone) {
    alert("Please enter your phone number");
    return;
  }
  
  const slots = getSlots();
  const cleanPhone = phone.replace(/[^0-9]/g, "");
  const matching = slots.filter(s => {
    if (!s.booked || !s.phone) return false;
    return s.phone.replace(/[^0-9]/g, "") === cleanPhone;
  });
  
  container.innerHTML = "";
  if (matching.length === 0) {
    container.innerHTML = `<p class="hub-empty-msg">No active appointments found for phone "${phone}".</p>`;
    return;
  }
  
  matching.forEach(slot => {
    const card = document.createElement("div");
    card.className = "hub-booking-card fade-in";
    card.innerHTML = `
      <div class="hub-booking-header">
        <span class="hub-booking-time">${slot.time}</span>
        <span class="hub-booking-date">${slot.date}</span>
      </div>
      <div class="hub-booking-body">
        <strong>Service:</strong> ${slot.service || "Strategy Consultation"}<br>
        <strong>Name:</strong> ${slot.name}<br>
        <strong>Email:</strong> ${slot.email || "N/A"}<br>
        <strong>Phone:</strong> ${slot.phone}
      </div>
      <div class="hub-booking-actions">
        <button class="btn-hub-reschedule" data-id="${slot.id}">🔄 Reschedule</button>
        <button class="btn-hub-cancel" data-id="${slot.id}">❌ Cancel</button>
      </div>
    `;
    container.appendChild(card);
  });
  
  // Wire reschedule buttons
  container.querySelectorAll(".btn-hub-reschedule").forEach(btn => {
    btn.addEventListener("click", () => {
      reschedulingSourceSlotId = btn.getAttribute("data-id");
      openHubRescheduleOverlay();
    });
  });
  
  // Wire cancel buttons
  container.querySelectorAll(".btn-hub-cancel").forEach(btn => {
    btn.addEventListener("click", () => {
      const slotId = btn.getAttribute("data-id");
      if (confirm("Are you sure you want to cancel this appointment?")) {
        cancelBookingById(slotId);
      }
    });
  });
}

// Cancel booking via customer hub
async function cancelBookingById(slotId) {
  const slots = getSlots();
  const slot = slots.find(s => s && String(s.id) === String(slotId));
  if (!slot) return;
  
  const cName = slot.name;
  const cPhone = slot.phone;
  const cEmail = slot.email || "guest@example.com";
  const cDate = slot.date;
  const cTime = slot.time;
  const cService = slot.service || "Strategy Consultation";
  
  slot.booked = false;
  slot.name = "";
  slot.phone = "";
  slot.email = "";
  slot.service = "";
  
  // Async cloud sync
  await window.dbUpsertSlot(slot);
  
  renderSlotsList();
  renderCalendar();
  performHubSearch(); // Reload hub list
  
  showToast("Appointment successfully cancelled.");
  
  triggerNotificationDispatch(cName, cPhone, cEmail, cDate, cTime, "cancel", "", "", cService);
}

// Render available slots overlay
function openHubRescheduleOverlay() {
  const overlay = document.getElementById("hubRescheduleOverlay");
  const slotsContainer = document.getElementById("hubRescheduleSlots");
  overlay.classList.remove("hidden");
  
  const slots = getSlots();
  const todayStr = getLocalDateString();
  const vacant = slots.filter(s => !s.booked && s.date >= todayStr);
  
  slotsContainer.innerHTML = "";
  if (vacant.length === 0) {
    slotsContainer.innerHTML = `<p class="hub-empty-msg">No alternative available slots scheduled.</p>`;
    return;
  }
  
  // Sort vacant slots chronologically
  vacant.sort((a,b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.time.localeCompare(b.time);
  });
  
  vacant.forEach(slot => {
    const card = document.createElement("div");
    card.className = "hub-vacant-slot-card";
    card.innerHTML = `
      <div class="hub-vacant-slot-dt">${slot.date} • ${slot.time}</div>
      <span class="hub-vacant-slot-badge">Select</span>
    `;
    card.addEventListener("click", () => {
      rescheduleSlot(reschedulingSourceSlotId, slot.id);
      overlay.classList.add("hidden");
    });
    slotsContainer.appendChild(card);
  });
}

// Atomic rescheduling transaction
window.rescheduleSlot = async function(originalId, targetId) {
  const slots = getSlots();
  const original = slots.find(s => s && String(s.id) === String(originalId));
  const target = slots.find(s => s && String(s.id) === String(targetId));
  
  if (!original || !target || !original.booked || target.booked) {
    alert("Rescheduling failed: Invalid slots selected.");
    return;
  }
  
  const cName = original.name;
  const cPhone = original.phone;
  const cEmail = original.email || "guest@example.com";
  const oldDate = original.date;
  const oldTime = original.time;
  const cService = original.service || "Strategy Consultation";
  
  // Transfer state
  target.booked = true;
  target.name = cName;
  target.phone = cPhone;
  target.email = cEmail;
  target.service = cService;
  
  // Clear original
  original.booked = false;
  original.name = "";
  original.phone = "";
  original.email = "";
  original.service = "";
  
  // Async cloud sync both slots
  await window.dbUpsertSlot(target);
  await window.dbUpsertSlot(original);
  
  // Refresh views
  renderSlotsList();
  renderCalendar();
  
  // If customer hub search phone is loaded, refresh search
  const hubSearchPhone = document.getElementById("hubSearchPhone");
  if (hubSearchPhone && hubSearchPhone.value) {
    performHubSearch();
  }
  
  showToast("Appointment successfully rescheduled!");
  
  // Dispatch alerts
  triggerNotificationDispatch(cName, cPhone, cEmail, target.date, target.time, "reschedule", oldDate, oldTime, cService);
};

// Sync telemetry badge state
async function syncCloudTelemetry() {
  const badge = document.getElementById("cloudStatusBadge");
  if (!badge) return;
  
  const connected = await window.initSupabase();
  if (connected) {
    badge.className = "cloud-status-badge online";
    badge.textContent = "Live Sync";
    
    // Pull latest data and re-render
    await window.dbGetSlots();
    renderCalendar();
    renderSlotsList();
    
    // Subscribe to live Postgres changes
    window.subscribeToLiveUpdates(() => {
      renderCalendar();
      renderSlotsList();
      // If customer hub is search-active, refresh lookup list
      const hubDrawer = document.getElementById("customerHubDrawer");
      if (hubDrawer && hubDrawer.classList.contains("open")) {
        const hubSearchPhone = document.getElementById("hubSearchPhone");
        if (hubSearchPhone && hubSearchPhone.value) {
          performHubSearch();
        }
      }
    });
  } else {
    badge.className = "cloud-status-badge offline";
    badge.textContent = "Offline";
  }
}

// Initialize Customer Page
document.addEventListener("DOMContentLoaded", () => {
  // Set default selected date to today
  dateInput.value = selectedDate;
  renderCalendar();
  renderSlotsList();
  injectNotificationSimulator(); // Inject silent tray out of box
  syncCloudTelemetry(); // Connect and sync to Supabase if credentials are present
  
  // Wire left sliding Customer Hub drawer controls
  const hubDrawer = document.getElementById("customerHubDrawer");
  const hubToggle = document.getElementById("customerHubToggle");
  const hubClose = document.getElementById("customerHubClose");
  const hubSearchBtn = document.getElementById("hubSearchBtn");
  const hubSearchPhone = document.getElementById("hubSearchPhone");
  const hubRescheduleClose = document.getElementById("hubRescheduleClose");
  const hubRescheduleOverlay = document.getElementById("hubRescheduleOverlay");

  if (hubToggle && hubDrawer) {
    hubToggle.addEventListener("click", () => {
      hubDrawer.classList.toggle("open");
      if (hubDrawer.classList.contains("open")) {
        hubSearchPhone.focus();
      }
    });
  }

  if (hubClose && hubDrawer) {
    hubClose.addEventListener("click", () => {
      hubDrawer.classList.remove("open");
      hubRescheduleOverlay.classList.add("hidden");
    });
  }

  if (hubSearchBtn) {
    hubSearchBtn.addEventListener("click", performHubSearch);
  }

  if (hubSearchPhone) {
    hubSearchPhone.addEventListener("keydown", (e) => {
      if (e.key === "Enter") performHubSearch();
    });
  }

  if (hubRescheduleClose && hubRescheduleOverlay) {
    hubRescheduleClose.addEventListener("click", () => {
      hubRescheduleOverlay.classList.add("hidden");
    });
  }

  // ⭐ Ratings & Testimonials Client Submission
  let selectedUserRating = 5;
  const ratingStars = document.querySelectorAll("#hubRatingStars .star-rating");
  
  ratingStars.forEach(star => {
    star.addEventListener("click", () => {
      selectedUserRating = parseInt(star.getAttribute("data-rating"));
      
      // Update visual stars state
      ratingStars.forEach(s => {
        const r = parseInt(s.getAttribute("data-rating"));
        if (r <= selectedUserRating) {
          s.classList.add("active");
        } else {
          s.classList.remove("active");
        }
      });
    });
  });
  
  // Default visual state is 5 stars active
  ratingStars.forEach(s => s.classList.add("active"));

  const submitFeedbackBtn = document.getElementById("submitFeedbackBtn");
  const feedbackName = document.getElementById("feedbackName");
  const feedbackComment = document.getElementById("feedbackComment");
  
  if (submitFeedbackBtn) {
    submitFeedbackBtn.addEventListener("click", async () => {
      const nameVal = feedbackName.value.trim();
      const commentVal = feedbackComment.value.trim();
      
      if (!nameVal || !commentVal) {
        alert("Please provide both your name and a short comment.");
        return;
      }
      
      const newReview = {
        id: Date.now(),
        name: nameVal,
        rating: selectedUserRating,
        comment: commentVal,
        created_at: new Date().toISOString()
      };
      
      submitFeedbackBtn.disabled = true;
      submitFeedbackBtn.textContent = "Submitting...";
      
      const success = await window.dbAddReview(newReview);
      
      submitFeedbackBtn.disabled = false;
      submitFeedbackBtn.textContent = "Submit Review";
      
      if (success) {
        showToast("Thank you for your review!");
        feedbackName.value = "";
        feedbackComment.value = "";
        // Reset stars to 5
        selectedUserRating = 5;
        ratingStars.forEach(s => s.classList.add("active"));
      } else {
        showToast("Review saved locally!");
      }
    });
  }
});
