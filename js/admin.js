const dateInput = document.getElementById("dateInput");
const timeInput = document.getElementById("timeInput");
const slotList = document.getElementById("slotList");
const totalSlotsEl = document.getElementById("totalSlots");
const bookedSlotsEl = document.getElementById("bookedSlots");
const availableSlotsEl = document.getElementById("availableSlots");

// Add new slot
async function addSlot() {
  if (!dateInput.value || !timeInput.value) {
    alert("Select date and time");
    return;
  }

  const slots = getSlots();

  // Check if same date & time already exists
  const exists = slots.find(s => s.date === dateInput.value && s.time === timeInput.value);
  if (exists) {
    alert("This slot already exists!");
    return;
  }

  const newSlot = {
    id: Date.now(),
    date: dateInput.value,
    time: timeInput.value,
    booked: false,
    name: "",
    phone: ""
  };

  // Async cloud sync
  await window.dbUpsertSlot(newSlot);

  renderDashboard();

  // Clear inputs AFTER rendering
  dateInput.value = "";
  timeInput.value = "";
}

// Delete slot
async function deleteSlot(id) {
  await window.dbDeleteSlot(id);
  renderDashboard();
}

// Render all slots
function renderDashboard() {
  const slots = getSlots();

  const total = slots.length;
  const booked = slots.filter(s => s.booked).length;
  const available = total - booked;

  // Stats
  totalSlotsEl.textContent = total;
  bookedSlotsEl.textContent = booked;
  availableSlotsEl.textContent = available;

  // Occupancy calculations
  const percentage = total > 0 ? Math.round((booked / total) * 100) : 0;
  
  // Update visual radial gauge
  const progressCircle = document.getElementById("radialProgress");
  const percentageText = document.getElementById("radialPercentage");
  const statusBadge = document.getElementById("gaugeStatusText");
  const analysisMsg = document.getElementById("gaugeAnalysisMsg");

  if (progressCircle && percentageText) {
    percentageText.textContent = `${percentage}%`;
    
    // Circumference = 2 * PI * r = 251.2
    const circumference = 251.2;
    const offset = circumference - (percentage / 100) * circumference;
    progressCircle.style.strokeDashoffset = offset;

    // Dynamically toggle status badges and messages
    if (statusBadge && analysisMsg) {
      statusBadge.className = "gauge-status-badge"; // clear previous badge colors
      if (total === 0) {
        statusBadge.classList.add("badge-neutral");
        statusBadge.textContent = "No slots scheduled";
        analysisMsg.textContent = "Create available slots above to start booking customers.";
      } else if (percentage < 30) {
        statusBadge.classList.add("badge-low");
        statusBadge.textContent = "Low occupancy";
        analysisMsg.textContent = "Schedule density is low. Share your link or run marketing promotions!";
      } else if (percentage <= 75) {
        statusBadge.classList.add("badge-medium");
        statusBadge.textContent = "Optimal Load";
        analysisMsg.textContent = "Operations are balanced. Great work managing your shifts!";
      } else {
        statusBadge.classList.add("badge-high");
        statusBadge.textContent = "High Load";
        analysisMsg.textContent = "Capacity limit is near! Consider opening bulk slots for this weekend.";
      }
    }
  }

  // Update SaaS Service Analytics
  updateServiceAnalytics(slots);

  // Slot list
  slotList.innerHTML = "";

  if (slots.length === 0) {
    slotList.innerHTML = "<li>No slots added yet.</li>";
    return;
  }

  slots.forEach(slot => {
    const li = document.createElement("li");
    li.className = "slot-card fade-in";
    
    let actionButtons = `<button onclick="deleteSlot('${slot.id}')">❌ Delete</button>`;
    if (slot.booked) {
      actionButtons = `
        <button class="btn-reschedule" onclick="openAdminReschedule('${slot.id}')" style="margin-right: 6px;">🔄 Reschedule</button>
        <button onclick="deleteSlot('${slot.id}')">❌ Delete</button>
      `;
    }
    
    const serviceLabel = getServiceLabelWithEmoji(slot.service);
    
    li.innerHTML = `
      <div>
        <strong class="admin-slot-client-info">${slot.date} • ${slot.time}</strong><br>
        ${slot.booked ? `Booked by ${slot.name} (${slot.phone})<br><span class="admin-slot-service-tag">Service: <em>${serviceLabel}</em></span>` : `<span class="admin-slot-available-tag">Available</span>`}
      </div>
      <div style="display: flex; align-items: center;">
        ${actionButtons}
      </div>
    `;
    slotList.appendChild(li);
  });
}

// Toggle bulk recurring scheduler card
function toggleBulkForm() {
  const content = document.getElementById("bulkContent");
  const chevron = document.getElementById("bulkChevron");
  if (!content || !chevron) return;
  
  const isHidden = content.classList.toggle("hidden");
  chevron.classList.toggle("open", !isHidden);
}

// Generate slots in bulk
// Generate slots in bulk
async function addSlotsBulk() {
  const startDateInput = document.getElementById("bulkStartDate");
  const endDateInput = document.getElementById("bulkEndDate");
  const timesInput = document.getElementById("bulkTimesInput");
  
  if (!startDateInput.value || !endDateInput.value || !timesInput.value) {
    alert("Please fill in start date, end date, and at least one time slot.");
    return;
  }
  
  if (startDateInput.value > endDateInput.value) {
    alert("Start date must be before or equal to end date.");
    return;
  }
  
  // Get checked weekdays
  const checkedBoxes = document.querySelectorAll(".weekday-selector input:checked");
  if (checkedBoxes.length === 0) {
    alert("Please select at least one weekday.");
    return;
  }
  const selectedWeekdays = Array.from(checkedBoxes).map(cb => parseInt(cb.value));
  
  // Parse times
  const times = timesInput.value.split(",")
    .map(t => t.trim())
    .filter(t => /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(t));
    
  if (times.length === 0) {
    alert("Please enter times in a valid HH:MM format (comma-separated, e.g., 09:00, 14:30).");
    return;
  }
  
  const slots = await window.dbGetSlots();
  let createdCount = 0;
  let skippedCount = 0;
  
  // Loop through dates
  let currentDate = new Date(startDateInput.value);
  const endDate = new Date(endDateInput.value);
  
  while (currentDate <= endDate) {
    const dayOfWeek = currentDate.getDay(); // 0 is Sunday, 1 is Monday, etc.
    
    if (selectedWeekdays.includes(dayOfWeek)) {
      const dateString = window.getLocalDateString(currentDate);
      
      times.forEach(time => {
        // Check duplicate
        const exists = slots.find(s => s.date === dateString && s.time === time);
        if (!exists) {
          slots.push({
            id: Date.now() + Math.floor(Math.random() * 100000),
            date: dateString,
            time: time,
            booked: false,
            name: "",
            phone: "",
            email: ""
          });
          createdCount++;
        } else {
          skippedCount++;
        }
      });
    }
    
    // Add one day
    currentDate.setDate(currentDate.getDate() + 1);
  }
  
  await window.dbSaveSlots(slots);
  renderDashboard();
  
  // Reset form
  startDateInput.value = "";
  endDateInput.value = "";
  timesInput.value = "";
  checkedBoxes.forEach(cb => cb.checked = false);
  
  // Collapse form
  toggleBulkForm();
  
  // Alert success
  const duplicateAlertMsg = skippedCount > 0 ? ` (skipped ${skippedCount} duplicates)` : "";
  alert(`Successfully generated ${createdCount} available slots${duplicateAlertMsg}!`);
}

// Initialize
document.addEventListener("DOMContentLoaded", () => {
  renderDashboard();
  loadNotificationSettingsForm();
  loadCloudConnectionForm();
  syncCloudTelemetry();
  
  // Render local/cached reviews immediately
  renderReviews();
  
  // Spotlight tour first-time visitor auto trigger
  setTimeout(() => {
    if (!localStorage.getItem("admin_spotlight_completed")) {
      window.startSpotlightTour();
    }
  }, 1000);
});

// Toggle notification card
function toggleNotificationHub() {
  const content = document.getElementById("notifContent");
  const chevron = document.getElementById("notifChevron");
  if (!content || !chevron) return;
  
  const isHidden = content.classList.toggle("hidden");
  chevron.classList.toggle("open", !isHidden);
}

// Load configurations into Admin form inputs
function loadNotificationSettingsForm() {
  const settings = getNotificationSettings();
  
  const emailEnabled = document.getElementById("emailEnabled");
  const smsEnabled = document.getElementById("smsEnabled");
  const emailjsServiceId = document.getElementById("emailjsServiceId");
  const emailjsTemplateId = document.getElementById("emailjsTemplateId");
  const emailjsPublicKey = document.getElementById("emailjsPublicKey");
  const adminEmail = document.getElementById("adminEmail");
  const smsWebhookUrl = document.getElementById("smsWebhookUrl");

  if (emailEnabled) emailEnabled.checked = settings.emailEnabled;
  if (smsEnabled) smsEnabled.checked = settings.smsEnabled;
  if (emailjsServiceId) emailjsServiceId.value = settings.emailjsServiceId;
  if (emailjsTemplateId) emailjsTemplateId.value = settings.emailjsTemplateId;
  if (emailjsPublicKey) emailjsPublicKey.value = settings.emailjsPublicKey;
  if (adminEmail) adminEmail.value = settings.adminEmail;
  if (smsWebhookUrl) smsWebhookUrl.value = settings.smsWebhookUrl;
}

// Save configurations from Admin form inputs
function saveNotificationSettingsForm() {
  const settings = {
    emailEnabled: document.getElementById("emailEnabled").checked,
    smsEnabled: document.getElementById("smsEnabled").checked,
    emailjsServiceId: document.getElementById("emailjsServiceId").value.trim(),
    emailjsTemplateId: document.getElementById("emailjsTemplateId").value.trim(),
    emailjsPublicKey: document.getElementById("emailjsPublicKey").value.trim(),
    adminEmail: document.getElementById("adminEmail").value.trim(),
    smsWebhookUrl: document.getElementById("smsWebhookUrl").value.trim()
  };

  saveNotificationSettings(settings);
  alert("🔔 Notification settings successfully saved to localStorage!");
  
  // Collapse form
  toggleNotificationHub();
}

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
   STEP 5: ADMIN RESCHEDULING ENGINE
====================================================== */

let adminReschedulingSourceSlotId = null;

// Open Admin Reschedule Modal
function openAdminReschedule(slotId) {
  adminReschedulingSourceSlotId = slotId;
  const modal = document.getElementById("adminRescheduleModal");
  const targetInfo = document.getElementById("adminRescheduleTargetInfo");
  const vacantSlotsList = document.getElementById("adminVacantSlotsList");

  if (!modal || !targetInfo || !vacantSlotsList) return;

  const slots = getSlots();
  const original = slots.find(s => s && String(s.id) === String(slotId));
  if (!original) return;

  targetInfo.innerHTML = `
    Select an alternative vacant slot to reassign the appointment of <strong>${original.name}</strong> (${original.phone}) currently scheduled for <strong>${original.date} • ${original.time}</strong>.
  `;

  const todayStr = window.getLocalDateString();
  const vacant = slots.filter(s => !s.booked && s.date >= todayStr);

  vacantSlotsList.innerHTML = "";
  if (vacant.length === 0) {
    vacantSlotsList.innerHTML = `<p style="font-size: 12px; color: #64748b; text-align: center; margin: 20px 0;">No alternative available slots scheduled.</p>`;
    modal.classList.remove("hidden");
    return;
  }

  // Sort vacant slots chronologically
  vacant.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.time.localeCompare(b.time);
  });

  vacant.forEach(slot => {
    const btn = document.createElement("button");
    btn.className = "admin-vacant-slot-btn";
    btn.innerHTML = `
      <div class="admin-vacant-slot-info">${slot.date} • ${slot.time}</div>
      <span class="admin-vacant-slot-tag">Select</span>
    `;
    btn.addEventListener("click", () => {
      adminRescheduleSlot(adminReschedulingSourceSlotId, slot.id);
    });
    vacantSlotsList.appendChild(btn);
  });

  modal.classList.remove("hidden");
}

// Close Admin Reschedule Modal
function closeAdminRescheduleModal() {
  const modal = document.getElementById("adminRescheduleModal");
  if (modal) {
    modal.classList.add("hidden");
  }
  adminReschedulingSourceSlotId = null;
}

// Admin Rescheduling Transaction
async function adminRescheduleSlot(originalId, targetId) {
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

  // Close modal and refresh dashboard
  closeAdminRescheduleModal();
  renderDashboard();

  // Dispatch alerts
  triggerNotificationDispatch(cName, cPhone, cEmail, target.date, target.time, "reschedule", oldDate, oldTime, cService);
}

/* ======================================================
   STEP 6: CLOUD DATABASE SYNC ENGINE CONTROLS
====================================================== */

// Toggle cloud sync card
function toggleCloudSyncConsole() {
  const content = document.getElementById("cloudContent");
  const chevron = document.getElementById("cloudChevron");
  if (!content || !chevron) return;
  
  const isHidden = content.classList.toggle("hidden");
  chevron.classList.toggle("open", !isHidden);
}

// Load cloud connection values
function loadCloudConnectionForm() {
  const urlInput = document.getElementById("supabaseUrlInput");
  const keyInput = document.getElementById("supabaseKeyInput");
  if (urlInput) urlInput.value = localStorage.getItem("supabase_url") || "";
  if (keyInput) keyInput.value = localStorage.getItem("supabase_key") || "";
}

// Save cloud connection values
async function saveCloudConnectionForm() {
  const urlInput = document.getElementById("supabaseUrlInput");
  const keyInput = document.getElementById("supabaseKeyInput");
  if (!urlInput || !keyInput) return;

  const url = urlInput.value.trim();
  const key = keyInput.value.trim();

  // If both empty, clear and disconnect
  if (!url && !key) {
    localStorage.removeItem("supabase_url");
    localStorage.removeItem("supabase_key");
    await syncCloudTelemetry();
    alert("Cloud credentials cleared. Operating in local mode.");
    toggleCloudSyncConsole();
    return;
  }

  if (!url || !key) {
    alert("Please provide both Supabase URL and Anonymous Key.");
    return;
  }

  // Save credentials
  saveCloudCredentials(url, key);

  // Initialize and check connection
  const success = await window.initSupabase();
  if (success) {
    alert("🟢 Successfully connected to Supabase Cloud Database!");
    await syncCloudTelemetry();
    toggleCloudSyncConsole();
  } else {
    alert("🔴 Failed to connect. Check your URL, Key, or network connection.");
    // Do not clear localStorage, so user can edit. But reset telemetry
    await syncCloudTelemetry();
  }
}

// Migrate local localStorage slots to Supabase
async function pushLocalSlotsToCloud() {
  if (!window.supabaseConnected || !window.supabaseClient) {
    alert("Please save a working cloud connection first!");
    return;
  }

  const slots = getSlots();
  if (slots.length === 0) {
    alert("No local slots found to migrate.");
    return;
  }

  const confirmPush = confirm(`Are you sure you want to push all ${slots.length} local slots to the cloud? This will upsert them into the database.`);
  if (!confirmPush) return;

  const pushBtn = document.getElementById("supabasePushBtn");
  let originalText = "🚀 Migrate to Cloud";
  if (pushBtn) {
    originalText = pushBtn.textContent;
    pushBtn.textContent = "⏳ Migrating...";
    pushBtn.disabled = true;
  }

  try {
    const success = await window.dbSaveSlots(slots);
    if (success) {
      alert("🚀 Successfully migrated all local slots to the Supabase Cloud!");
      // Pull fresh data to make sure local is perfectly synced
      await window.dbGetSlots();
      renderDashboard();
    } else {
      alert("🔴 Migration failed. Please check the browser console for details.");
    }
  } catch (err) {
    console.error("Migration error:", err);
    alert("🔴 Migration error: " + err.message);
  } finally {
    if (pushBtn) {
      pushBtn.textContent = originalText;
      pushBtn.disabled = false;
    }
  }
}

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
    renderDashboard();
    
    // Pull latest reviews and re-render
    await window.dbGetReviews();
    renderReviews();
    
    // Subscribe to live Postgres changes
    window.subscribeToLiveUpdates(() => {
      renderDashboard();
    });
    
    // Subscribe to live reviews changes
    window.subscribeToReviewsUpdates(() => {
      renderReviews();
    });
  } else {
    badge.className = "cloud-status-badge offline";
    badge.textContent = "Offline";
  }
}

/* ======================================================
   ⭐ CUSTOMER REVIEWS & FEEDBACK PANEL
====================================================== */

// Collapsible Customer Reviews Toggle
window.toggleReviewsFeed = function() {
  const content = document.getElementById("reviewsContent");
  const chevron = document.getElementById("reviewsChevron");
  if (!content) return;
  content.classList.toggle("hidden");
  if (chevron) {
    chevron.textContent = content.classList.contains("hidden") ? "▼" : "▲";
  }
};

// Render reviews to list in admin
window.renderReviews = async function() {
  const reviews = await window.dbGetReviews();
  const feedList = document.getElementById("reviewsFeedList");
  const badge = document.getElementById("avgRatingBadge");
  const stats = document.getElementById("reviewsStatsText");
  
  if (!feedList || !badge || !stats) return;
  
  feedList.innerHTML = "";
  
  if (reviews.length === 0) {
    feedList.innerHTML = `<div style="text-align: center; color: #64748b; padding: 20px; font-size: 12px;">No customer reviews submitted yet.</div>`;
    badge.textContent = "0.0 ★";
    stats.textContent = "Total Reviews: 0 | Average Rating: 0.0 Stars";
    return;
  }
  
  let totalRating = 0;
  reviews.forEach(review => {
    totalRating += review.rating;
    
    // Create card
    const card = document.createElement("div");
    card.className = "review-card";
    
    // Get client initials
    const initials = review.name ? review.name.trim().split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase() : "G";
    const dateStr = new Date(review.created_at).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
    
    const stars = "★".repeat(review.rating) + "☆".repeat(5 - review.rating);
    
    card.innerHTML = `
      <div class="review-avatar">${initials}</div>
      <div class="review-details">
        <div class="review-head-row">
          <h4 class="review-author">${review.name}</h4>
          <span class="review-date">${dateStr}</span>
        </div>
        <div class="review-stars-gold">${stars}</div>
        <p class="review-comment">${review.comment}</p>
      </div>
    `;
    feedList.appendChild(card);
  });
  
  const avg = (totalRating / reviews.length).toFixed(1);
  badge.textContent = `${avg} ★`;
  stats.textContent = `Total Reviews: ${reviews.length} | Average Rating: ${avg} Stars`;
};

/* ======================================================
   🧭 SPOTLIGHT WALKTHROUGH ONBOARDING COORDINATOR
====================================================== */

let currentSpotlightStep = 0;
const spotlightSteps = [
  {
    elementId: "addSlotCard",
    title: "📅 Add Individual Slots",
    desc: "Create specific, individual slots by picking a date and time. Ideal for custom or last-minute availability!",
    arrow: "arrow-top"
  },
  {
    elementId: "bulkScheduleCard",
    title: "✨ Bulk Recurring Scheduler",
    desc: "Generate dozens of slots across a date range and select specific days of the week in seconds! Drastically saves administrative overhead.",
    arrow: "arrow-top",
    onShow: () => {
      const content = document.getElementById("bulkContent");
      if (content && content.classList.contains("hidden")) {
        toggleBulkForm();
      }
    }
  },
  {
    elementId: "notifHubCard",
    title: "🔔 Notification Settings Hub",
    desc: "Configure master Email and SMS webhook alerts. Keep both business operators and booked clients notified in real-time!",
    arrow: "arrow-top",
    onShow: () => {
      const content = document.getElementById("notifContent");
      if (content && content.classList.contains("hidden")) {
        toggleNotificationHub();
      }
    }
  },
  {
    elementId: "cloudSyncCard",
    title: "🚀 Supabase Real-time Cloud Sync",
    desc: "Save credentials for your cloud database to activate real-time synchronization. Keeps client and dashboard pages perfectly aligned!",
    arrow: "arrow-top",
    onShow: () => {
      const content = document.getElementById("cloudContent");
      if (content && content.classList.contains("hidden")) {
        toggleCloudSyncConsole();
      }
    }
  },
  {
    elementId: "analyticsCard",
    title: "📊 Occupancy Velocity & Analytics",
    desc: "Monitor operational capacity, see your scheduling velocity, and analyze total slot consumption rates through interactive radial graphs.",
    arrow: "arrow-bottom"
  },
  {
    elementId: "reviewsCard",
    title: "⭐ Customer Reviews Feed",
    desc: "Browse client reviews, testimonials, and average customer satisfaction rates. Automatically pulls in live customer portal comments!",
    arrow: "arrow-bottom",
    onShow: () => {
      const content = document.getElementById("reviewsContent");
      if (content && content.classList.contains("hidden")) {
        toggleReviewsFeed();
      }
    }
  }
];

window.startSpotlightTour = function() {
  const overlay = document.getElementById("spotlightTourOverlay");
  if (!overlay) return;
  overlay.classList.remove("hidden");
  currentSpotlightStep = 0;
  showSpotlightStep();
};

function showSpotlightStep() {
  // Clear previous highlighted target
  document.querySelectorAll(".spotlight-target").forEach(el => {
    el.classList.remove("spotlight-target");
  });
  
  const step = spotlightSteps[currentSpotlightStep];
  const target = document.getElementById(step.elementId);
  const bubble = document.getElementById("spotlightBubble");
  const arrow = document.getElementById("spotlightArrow");
  
  if (!target || !bubble) {
    finishSpotlightTour();
    return;
  }
  
  // Apply visual trigger hooks
  if (step.onShow) {
    step.onShow();
  }
  
  // Highlight target
  target.classList.add("spotlight-target");
  target.scrollIntoView({ behavior: "smooth", block: "center" });
  
  // Populate bubble text
  document.getElementById("spotlightTitle").innerHTML = `<span>🧭</span> ${step.title}`;
  document.getElementById("spotlightDesc").textContent = step.desc;
  
  // Update button text
  const nextBtn = document.getElementById("spotlightNextBtn");
  if (currentSpotlightStep === spotlightSteps.length - 1) {
    nextBtn.textContent = "Finish Tour 🎉";
  } else {
    nextBtn.textContent = "Next ➔";
  }
  
  // Set arrow direction class
  arrow.className = `spotlight-bubble-arrow ${step.arrow}`;
  
  // Position bubble dynamically using target client bounds
  setTimeout(() => {
    const targetRect = target.getBoundingClientRect();
    const bubbleWidth = 280;
    
    let top, left;
    
    if (step.arrow === "arrow-top") {
      top = targetRect.bottom + window.scrollY + 12;
      left = targetRect.left + (targetRect.width - bubbleWidth) / 2;
    } else {
      const bubbleHeight = bubble.offsetHeight || 150;
      top = targetRect.top + window.scrollY - bubbleHeight - 12;
      left = targetRect.left + (targetRect.width - bubbleWidth) / 2;
    }
    
    if (left < 10) left = 10;
    if (left + bubbleWidth > window.innerWidth - 10) {
      left = window.innerWidth - bubbleWidth - 10;
    }
    
    bubble.style.top = `${top}px`;
    bubble.style.left = `${left}px`;
    bubble.classList.add("visible");
  }, 150);
}

function finishSpotlightTour() {
  const overlay = document.getElementById("spotlightTourOverlay");
  if (overlay) overlay.classList.add("hidden");
  
  document.querySelectorAll(".spotlight-target").forEach(el => {
    el.classList.remove("spotlight-target");
  });
  
  localStorage.setItem("admin_spotlight_completed", "true");
}

// Bind spotlight buttons
const skipBtn = document.getElementById("spotlightSkipBtn");
const nextBtn = document.getElementById("spotlightNextBtn");

if (skipBtn) {
  skipBtn.addEventListener("click", finishSpotlightTour);
}

if (nextBtn) {
  nextBtn.addEventListener("click", () => {
    currentSpotlightStep++;
    if (currentSpotlightStep >= spotlightSteps.length) {
      finishSpotlightTour();
    } else {
      showSpotlightStep();
    }
  });
}

/* ======================================================
   SAAS SERVICE UTILITIES & POPULARITY INSIGHTS
====================================================== */

const servicesList = [
  { name: "Strategy Consultation", label: "Strategy Consultation 💼", gradient: "linear-gradient(90deg, #6366f1, #3b82f6)" },
  { name: "Technical System Audit", label: "Technical System Audit 🛠️", gradient: "linear-gradient(90deg, #3b82f6, #2563eb)" },
  { name: "UI/UX Design Review", label: "UI/UX Design Review 🎨", gradient: "linear-gradient(90deg, #ec4899, #db2777)" },
  { name: "Premium 1-on-1 Support", label: "Premium 1-on-1 Support 📞", gradient: "linear-gradient(90deg, #10b981, #059669)" }
];

function getServiceLabelWithEmoji(serviceName) {
  const map = {
    "Strategy Consultation": "Strategy Consultation 💼",
    "Technical System Audit": "Technical System Audit 🛠️",
    "UI/UX Design Review": "UI/UX Design Review 🎨",
    "Premium 1-on-1 Support": "Premium 1-on-1 Support 📞"
  };
  return map[serviceName] || serviceName || "Strategy Consultation 💼";
}

function updateServiceAnalytics(slots) {
  const barsContainer = document.getElementById("serviceAnalyticsBars");
  if (!barsContainer) return;

  const bookedSlots = slots.filter(s => s.booked);
  const totalBooked = bookedSlots.length;

  const counts = {
    "Strategy Consultation": 0,
    "Technical System Audit": 0,
    "UI/UX Design Review": 0,
    "Premium 1-on-1 Support": 0
  };

  bookedSlots.forEach(slot => {
    const sName = slot.service || "Strategy Consultation";
    if (counts[sName] !== undefined) {
      counts[sName]++;
    } else {
      const normalized = Object.keys(counts).find(k => sName.startsWith(k));
      if (normalized) {
        counts[normalized]++;
      } else {
        counts["Strategy Consultation"]++;
      }
    }
  });

  barsContainer.innerHTML = "";

  servicesList.forEach(service => {
    const count = counts[service.name];
    const percentage = totalBooked > 0 ? Math.round((count / totalBooked) * 100) : 0;

    const row = document.createElement("div");
    row.className = "service-analytics-row";
    row.style.marginBottom = "8px";
    row.innerHTML = `
      <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px;">
        <span style="font-weight: 500; font-family: inherit;">${service.label}</span>
        <span style="font-weight: 600; font-family: inherit;">${count} (${percentage}%)</span>
      </div>
      <div style="background: rgba(120, 120, 120, 0.15); height: 8px; border-radius: 4px; overflow: hidden; position: relative;">
        <div style="background: ${service.gradient}; width: ${percentage}%; height: 100%; border-radius: 4px; transition: width 0.6s cubic-bezier(0.4, 0, 0.2, 1);"></div>
      </div>
    `;
    barsContainer.appendChild(row);
  });
}

