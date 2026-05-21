/**
 * AI Assistant & Copilot for Slot Booking App
 * Powered by Google Gemini 2.5 Flash API with a smart offline mock fallback.
 */

(function () {
  // Check if we are in admin mode or customer mode
  const isAdmin = document.getElementById("slotList") !== null;
  const pageType = isAdmin ? "admin" : "customer";

  // Store references to elements
  let drawer, toggleBtn, messagesContainer, chatInput, settingsPanel, apiKeyInput, chipsContainer;

  // Initialize AI Widget once DOM is loaded
  document.addEventListener("DOMContentLoaded", () => {
    injectWidget();
    loadApiKey();
    addInitialMessage();
    renderChips();
    syncTheme();

    // Listen to theme toggle click if available
    const themeBtn = document.getElementById("themeToggle");
    if (themeBtn) {
      themeBtn.addEventListener("click", () => {
        setTimeout(syncTheme, 50); // small delay to allow theme class to toggle
      });
    }
  });

  // Sync theme of AI drawer with the body theme
  function syncTheme() {
    if (!drawer) return;
    if (document.body.classList.contains("dark")) {
      drawer.style.color = "var(--text-dark)";
    } else {
      drawer.style.color = "var(--text-light)";
    }
  }

  // Inject beautiful glassmorphic UI elements
  function injectWidget() {
    // 1. Create Floating Button
    toggleBtn = document.createElement("button");
    toggleBtn.className = "ai-toggle-btn";
    toggleBtn.innerHTML = "✨";
    toggleBtn.title = isAdmin ? "Open Admin AI Copilot" : "Open AI Booking Assistant";
    document.body.appendChild(toggleBtn);

    // 2. Create Chat Drawer Panel
    drawer = document.createElement("div");
    drawer.className = "ai-chat-drawer";
    drawer.innerHTML = `
      <!-- Action Toast Notification -->
      <div class="ai-action-toast" id="aiActionToast">Database Updated!</div>
      
      <!-- Header -->
      <div class="ai-chat-header">
        <div class="ai-chat-header-info">
          <div class="ai-chat-avatar">✨</div>
          <div>
            <h4 class="ai-chat-title">${isAdmin ? "Admin AI Copilot" : "AI Assistant"}</h4>
            <p class="ai-chat-subtitle">${isAdmin ? "Smart Operations Panel" : "Instant Slot Scheduler"}</p>
          </div>
        </div>
        <div class="ai-chat-controls">
          <button class="ai-icon-btn" id="aiSettingsToggle" title="Settings">⚙️</button>
          <button class="ai-icon-btn" id="aiChatClose" title="Close">❌</button>
        </div>
      </div>

      <!-- Settings Panel -->
      <div class="ai-settings-panel" id="aiSettingsPanel">
        <strong>Gemini API Configuration</strong>
        <p style="margin:0; font-size:10px; color:#64748b;">Enter your Gemini API key to enable advanced voice and natural scheduling. Keys are stored locally.</p>
        <input type="password" id="aiApiKeyInput" placeholder="Enter Gemini API Key..." />
      </div>

      <!-- Messages Area -->
      <div class="ai-chat-messages" id="aiChatMessages"></div>

      <!-- Quick Suggestion Chips -->
      <div class="ai-chips-container" id="aiChipsContainer"></div>

      <!-- Footer Input Row -->
      <div class="ai-chat-footer">
        <input type="text" id="aiChatInput" placeholder="Ask anything..." />
        <button class="ai-send-btn" id="aiSendBtn">➡️</button>
      </div>
    `;
    document.body.appendChild(drawer);

    // Elements lookup
    messagesContainer = document.getElementById("aiChatMessages");
    chatInput = document.getElementById("aiChatInput");
    settingsPanel = document.getElementById("aiSettingsPanel");
    apiKeyInput = document.getElementById("aiApiKeyInput");
    chipsContainer = document.getElementById("aiChipsContainer");

    // Wire events
    toggleBtn.addEventListener("click", toggleDrawer);
    document.getElementById("aiChatClose").addEventListener("click", toggleDrawer);
    
    // Toggle settings panel
    document.getElementById("aiSettingsToggle").addEventListener("click", () => {
      settingsPanel.classList.toggle("open");
    });

    // API Key input change listener
    apiKeyInput.addEventListener("input", () => {
      const val = apiKeyInput.value.trim();
      if (val) {
        localStorage.setItem("gemini_api_key", val);
      } else {
        localStorage.removeItem("gemini_api_key");
      }
    });

    // Send button event
    document.getElementById("aiSendBtn").addEventListener("click", handleUserSend);

    // Input Enter key press
    chatInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") handleUserSend();
    });
  }

  // Open/Close Drawer with slide effect
  function toggleDrawer() {
    const isOpen = drawer.classList.toggle("open");
    if (isOpen) {
      chatInput.focus();
      // Scroll to bottom
      setTimeout(() => {
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
      }, 100);
    }
  }

  // Load Saved API Key
  function loadApiKey() {
    const saved = localStorage.getItem("gemini_api_key") || "";
    if (saved && apiKeyInput) {
      apiKeyInput.value = saved;
    }
  }

  // Append initial welcome message based on page mode
  function addInitialMessage() {
    const msg = isAdmin
      ? "Hello Admin! I am your AI Copilot. I can compile slot statistics, schedule slots in bulk, or clean up slots for you. Try asking me to **'optimize my slots'** or **'show stats'**."
      : "Hi there! I am your AI Booking Assistant. I can check slot availability, book an appointment directly, or walk you through rescheduling. Try asking me **'What slots are open today?'**.";
    addMessage("system", msg);
  }

  // Render clickable quick-prompts chips
  const customerChips = [
    "📅 What slots are open today?",
    "✨ Book a slot for tomorrow",
    "❓ How do I cancel an appointment?"
  ];

  const adminChips = [
    "📊 Show slot statistics",
    "➕ Create slots for tomorrow",
    "🧹 Clear all slots"
  ];

  function renderChips(customList = null) {
    chipsContainer.innerHTML = "";
    const list = customList || (isAdmin ? adminChips : customerChips);
    list.forEach(chipText => {
      const chip = document.createElement("button");
      chip.className = "ai-chip";
      chip.textContent = chipText;
      chip.addEventListener("click", () => {
        chatInput.value = chipText.replace(/^[📅✨❓📊➕🧹]\s*/, "");
        handleUserSend();
      });
      chipsContainer.appendChild(chip);
    });
  }

  // Helper to add chat bubble
  function addMessage(sender, text, isHtml = false) {
    const bubble = document.createElement("div");
    bubble.className = `ai-message ${sender}`;
    if (isHtml) {
      bubble.innerHTML = text;
    } else {
      bubble.innerText = text;
    }
    messagesContainer.appendChild(bubble);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    return bubble;
  }

  // Helper to add toast alert
  function showToast(text) {
    const toast = document.getElementById("aiActionToast");
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add("show");
    setTimeout(() => {
      toast.classList.remove("show");
    }, 2500);
  }

  // Show or remove typing bubble
  let typingBubble = null;
  function showTypingIndicator(show) {
    if (show) {
      if (typingBubble) return;
      typingBubble = document.createElement("div");
      typingBubble.className = "typing-indicator";
      typingBubble.innerHTML = `
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
      `;
      messagesContainer.appendChild(typingBubble);
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    } else {
      if (typingBubble) {
        typingBubble.remove();
        typingBubble = null;
      }
    }
  }

  // Send message action
  async function handleUserSend() {
    const query = chatInput.value.trim();
    if (!query) return;

    // Echo User Message
    addMessage("user", query);
    chatInput.value = "";

    // Show AI is thinking
    showTypingIndicator(true);

    // Call AI Engine (with delay to look natural)
    setTimeout(async () => {
      try {
        const apiKey = localStorage.getItem("gemini_api_key");
        if (apiKey) {
          await callGeminiAPI(query, apiKey);
        } else {
          await runLocalFallback(query);
        }
      } catch (err) {
        console.error("AI Error:", err);
        addMessage("system", "Oops, I encountered a communication problem. Please verify your internet connection or Gemini API key settings.");
      } finally {
        showTypingIndicator(false);
      }
    }, 600);
  }

  // 1. GEMINI LIVE API ENGINE
  async function callGeminiAPI(query, apiKey) {
    let slots = await window.dbGetSlots();
    slots = (slots || []).filter(s => s);
    const todayStr = window.getLocalDateString();
    const nowTimeStr = new Date().toTimeString().split(" ")[0].substring(0, 5);
    const dayOfWeek = new Date().toLocaleDateString("en-US", { weekday: "long" });

    // System prompt describing schema, database context, and actions
    const systemPrompt = `
You are a highly capable AI Assistant integrated directly into a client-side Slot Booking Application.
Your user context is: ${pageType.toUpperCase()} MODE.
Today's local date is: ${todayStr} (it is a ${dayOfWeek}). Current local time is: ${nowTimeStr}.

The database synchronization status is: ${window.supabaseConnected ? "CONNECTED TO SUPABASE CLOUD (Live Real-time Sync active)" : "OFFLINE (Operating on local storage)"}.
If the user asks about the database sync or cloud connection status, check the status above and explain conversationally. If they are offline and want to sync, explain that they can link their free Supabase instance in the Cloud Database Sync Console on the Admin panel.

You have read-write access to the application's slots database. The current slots data is:
${JSON.stringify(slots, null, 2)}

Your primary job is to converse with the user and return a structured JSON response containing:
1. "reply": A concise, friendly conversational message summarizing your response. Make sure dates are formatted nicely. Use bold formatting where appropriate.
2. "action": An optional database operation to execute based on user intent.
3. "suggestedPrompts": An array of 2-3 short suggestion chips (1-4 words each, without emojis) for the next turn.

CRITICAL: Return ONLY a valid raw JSON object. Do not wrap it in markdown code blocks like \`\`\`json. The response MUST parse directly with JSON.parse().

Here are the supported actions for the database:

CUSTOMER MODE ACTIONS:
- BOOK_SLOT: Books a slot for a customer.
  Format: { "type": "BOOK_SLOT", "slotId": NUMBER_ID, "name": "CUSTOMER_NAME", "phone": "PHONE_NUMBER", "email": "CUSTOMER_EMAIL", "service": "SERVICE_NAME" }
  Rule: Ensure slotId exists in slots list, and is currently booked = false. You must gather or ask the user for name, phone, and email if they aren't provided. You should also proactively detect if they mention their desired service or category (matching one of the four supported categories: 'Strategy Consultation', 'Technical System Audit', 'UI/UX Design Review', 'Premium 1-on-1 Support'). If not specified or recognized, assign 'Strategy Consultation' as a sensible default. Capture email is required so that we can send an instant booking confirmation via Email & SMS alerts!
- CANCEL_BOOKING: Cancels a booking, making the slot available again.
  Format: { "type": "CANCEL_BOOKING", "slotId": NUMBER_ID }
  Rule: Reset booked = false, name = "", phone = "", email = "", service = "".
- RESCHEDULE_SLOT: Transfers an existing booking to a new vacant slot.
  Format: { "type": "RESCHEDULE_SLOT", "originalSlotId": NUMBER_ID, "newSlotId": NUMBER_ID }
  Rule: Transports all client details (name, phone, email, service) from originalSlotId (currently booked) to newSlotId (currently vacant) atomically, and resets the original slot. If you cannot find the customer's active booking, ask for their phone number conversationally to search the database!

ADMIN MODE ACTIONS:
- CREATE_SLOTS: Creates one or multiple new available slots.
  Format: { "type": "CREATE_SLOTS", "slots": [{ "date": "YYYY-MM-DD", "time": "HH:MM" }] }
  Rule: Avoid duplicates with existing slots. Ensure dates are today or in the future.
- DELETE_SLOT: Removes a slot entirely.
  Format: { "type": "DELETE_SLOT", "slotId": NUMBER_ID }
- CLEAR_SLOTS: Removes all slots completely.
  Format: { "type": "CLEAR_SLOTS" }
- RESCHEDULE_SLOT: Reschedules any client's appointment to a new vacant slot.
  Format: { "type": "RESCHEDULE_SLOT", "originalSlotId": NUMBER_ID, "newSlotId": NUMBER_ID }
  Rule: Transfers the booked customer details from the source slot to the target vacant slot.

If the user wants to book or perform an action but did not specify mandatory details (e.g., date, time, customer name, phone number, or email in customer mode), DO NOT execute the action. Instead, reply conversationally asking for the missing details, and set action to null.

JSON Schema format to return:
{
  "reply": "Conversational reply...",
  "action": { "type": "ACTION_TYPE", ... } or null,
  "suggestedPrompts": ["chip 1", "chip 2"]
}
`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: systemPrompt + "\n\nUser Query: " + query
              }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: "application/json"
        }
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${await response.text()}`);
    }

    const data = await response.json();
    const textResponse = data.candidates[0].content.parts[0].text;
    const result = JSON.parse(textResponse);

    // Render Reply
    addMessage("system", result.reply, true);

    // Execute Action if any
    if (result.action) {
      await executeDatabaseAction(result.action);
    }

    // Render new chips
    if (result.suggestedPrompts && result.suggestedPrompts.length > 0) {
      renderChips(result.suggestedPrompts);
    }
  }

  // 2. DATABASE OPERATIONS WRAPER
  async function executeDatabaseAction(action) {
    let updated = false;
    let toastMessage = "Database Synchronized!";

    switch (action.type) {
      case "BOOK_SLOT": {
        let slots = await window.dbGetSlots();
        slots = (slots || []).filter(s => s);
        const slot = slots.find(s => s && String(s.id) === String(action.slotId));
        if (slot && !slot.booked) {
          slot.booked = true;
          slot.name = action.name || "AI Guest";
          slot.phone = action.phone || "N/A";
          slot.email = action.email || "guest@example.com";
          slot.service = action.service || "Strategy Consultation";
          
          await window.dbUpsertSlot(slot);
          updated = true;
          toastMessage = `Slot Booked for ${slot.name}!`;

          // Instantly trigger notification dispatch simulator
          if (typeof triggerNotificationDispatch === "function") {
            triggerNotificationDispatch(slot.name, slot.phone, slot.email, slot.date, slot.time, "booking", "", "", slot.service);
          }
        }
        break;
      }
      case "CANCEL_BOOKING": {
        let slots = await window.dbGetSlots();
        slots = (slots || []).filter(s => s);
        const slot = slots.find(s => s && String(s.id) === String(action.slotId));
        if (slot && slot.booked) {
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
          
          await window.dbUpsertSlot(slot);
          updated = true;
          toastMessage = `Booking Cancelled!`;

          // Instantly trigger notification dispatch simulator
          if (typeof triggerNotificationDispatch === "function") {
            triggerNotificationDispatch(cName, cPhone, cEmail, cDate, cTime, "cancel", "", "", cService);
          }
        }
        break;
      }
      case "RESCHEDULE_SLOT": {
        let slots = await window.dbGetSlots();
        slots = (slots || []).filter(s => s);
        const original = slots.find(s => s && String(s.id) === String(action.originalSlotId));
        const target = slots.find(s => s && String(s.id) === String(action.newSlotId));
        
        if (original && target && original.booked && !target.booked) {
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
          
          await window.dbUpsertSlot(target);
          await window.dbUpsertSlot(original);
          updated = true;
          toastMessage = `Rescheduled from ${oldTime} to ${target.time}!`;
          
          // Dispatch alerts
          if (typeof triggerNotificationDispatch === "function") {
            triggerNotificationDispatch(cName, cPhone, cEmail, target.date, target.time, "reschedule", oldDate, oldTime, cService);
          }
        }
        break;
      }
      case "CREATE_SLOTS": {
        let slots = await window.dbGetSlots();
        slots = (slots || []).filter(s => s);
        if (action.slots && Array.isArray(action.slots)) {
          let duplicates = 0;
          const slotsToAdd = [];
          action.slots.forEach(newSlot => {
            const exists = slots.find(s => s && s.date === newSlot.date && s.time === newSlot.time);
            if (!exists) {
              slotsToAdd.push({
                id: Date.now() + Math.floor(Math.random() * 10000),
                date: newSlot.date,
                time: newSlot.time,
                booked: false,
                name: "",
                phone: "",
                email: ""
              });
            } else {
              duplicates++;
            }
          });
          if (slotsToAdd.length > 0) {
            const merged = [...slots, ...slotsToAdd];
            await window.dbSaveSlots(merged);
            updated = true;
          }
          toastMessage = duplicates > 0 
            ? `Added slots! (${duplicates} duplicates skipped)` 
            : `Successfully added ${action.slots.length} slot(s)!`;
        }
        break;
      }
      case "DELETE_SLOT": {
        await window.dbDeleteSlot(Number(action.slotId));
        updated = true;
        toastMessage = `Slot Deleted!`;
        break;
      }
      case "CLEAR_SLOTS": {
        await window.dbSaveSlots([]);
        updated = true;
        toastMessage = `All Slots Cleared!`;
        break;
      }
    }

    if (updated) {
      showToast(toastMessage);
      
      // Instantly reload local UI components dynamically
      if (typeof renderSlots === "function") {
        renderSlots();
      }
      if (typeof renderDashboard === "function") {
        renderDashboard();
      }
    }
  }

  // 3. SMART LOCAL FALLBACK SIMULATOR
  async function runLocalFallback(query) {
    const cleanQuery = query.toLowerCase().trim();
    let slots = getSlots();
    slots = (slots || []).filter(s => s);
    const today = window.getLocalDateString();
    const tomorrow = window.getLocalDateString(new Date(Date.now() + 86400000));

    // Notification info box advising them to connect API key
    let resultReply = "";
    let nextChips = [];
    let executedAction = null;

    // Render alert prompting API key entry
    const apiAlert = `<div class="ai-message info-alert">💡 <strong>Pro Tip:</strong> Enter a Gemini API Key in the settings (⚙️) above to get full natural voice control & statistics analysis!</div>`;

    if (cleanQuery.includes("sync") || cleanQuery.includes("cloud") || cleanQuery.includes("connection")) {
      const state = window.supabaseConnected ? "CONNECTED" : "OFFLINE";
      const dbType = window.supabaseConnected ? "Supabase Cloud Database" : "Local Browser Storage (localStorage)";
      resultReply = `🔍 **Database Synchronization Status:**<br><br>` +
                    `• **Connection Status**: ${window.supabaseConnected ? "🟢 Connected (Live Real-time Sync active)" : "🟡 Offline"}<br>` +
                    `• **Active Storage Engine**: ${dbType}<br><br>` +
                    (window.supabaseConnected 
                      ? `All bookings, cancellations, and reschedules are fully synced in real-time across all active portals and browsers.`
                      : `You are operating fully offline. To enable real-time synchronization, open the **✨ Cloud Database Sync Console** in the Admin page, enter your Supabase URL & Key, and click save!`);
      nextChips = isAdmin ? ["📊 Show slot statistics", "➕ Create slots for tomorrow"] : ["📅 What slots are open today?", "❓ How do I cancel?"];
    }
    else if (isAdmin) {
      // ADMIN FALLBACK ENGINE
      if (cleanQuery.includes("stat") || cleanQuery.includes("count") || cleanQuery.includes("dashboard") || cleanQuery.includes("forecast") || cleanQuery.includes("optimize")) {
        const total = slots.length;
        const booked = slots.filter(s => s.booked).length;
        const available = total - booked;
        const pct = total ? Math.round((booked/total)*100) : 0;
        
        // Day-of-week occupancy scanner
        const dayCounts = {};
        slots.forEach(s => {
          try {
            const d = new Date(s.date);
            const dayName = d.toLocaleDateString("en-US", { weekday: "long" });
            if (!dayCounts[dayName]) dayCounts[dayName] = { total: 0, booked: 0 };
            dayCounts[dayName].total++;
            if (s.booked) dayCounts[dayName].booked++;
          } catch(e) {}
        });

        let busyDayText = "No clear booking bottlenecks yet.";
        let highestRate = 0;
        Object.keys(dayCounts).forEach(day => {
          const rate = Math.round((dayCounts[day].booked / dayCounts[day].total) * 100);
          if (rate > highestRate && dayCounts[day].total > 0) {
            highestRate = rate;
            busyDayText = `**${day}s** represent your highest velocity days (currently at **${rate}% capacity**).`;
          }
        });

        resultReply = `### 📊 Live Analytics & AI Demand Report<br><br>` + 
                      `• **Total Allocated Capacity**: ${total} slots<br>` + 
                      `• **Booked Appointments**: ${booked} slots<br>` + 
                      `• **Remaining Vacancies**: ${available} slots<br>` + 
                      `• **Occupancy Coefficient**: **${pct}% capacity**.<br><br>` + 
                      `**🔍 AI Shift Forecaster Recommendation:**<br>` + 
                      `${busyDayText} ` + 
                      (pct > 70 
                        ? `Operational pressure is **High**. I recommend using the **Bulk Recurring Scheduler** to allocate 3 additional slots on peak days.`
                        : `Operations are **Balanced**. To stimulate demand, consider offering a limited *10% early-bird discount* on early morning available slots.`);
        
        nextChips = ["➕ Create slots for tomorrow", "🧹 Clear all slots", "📊 Show slot statistics"];
      } 
      else if (cleanQuery.includes("create") || cleanQuery.includes("add")) {
        // Check if query wants bulk slots
        const isBulk = cleanQuery.includes("week") || cleanQuery.includes("recurring") || cleanQuery.includes("every") || cleanQuery.includes("multiple") || cleanQuery.includes("bulk") || cleanQuery.includes("days");
        
        // Extract all times: e.g. "9:00", "14:30"
        let times = [];
        const timesMatch = cleanQuery.match(/([0-1]?[0-9]|2[0-3]):[0-5][0-9]/g);
        if (timesMatch) {
          times = Array.from(timesMatch);
        } else {
          // Default fallback times based on context
          if (cleanQuery.includes("afternoon")) times = ["14:00", "16:00"];
          else if (cleanQuery.includes("morning")) times = ["09:00", "11:00"];
          else times = ["10:00"];
        }

        const dateList = [];
        if (isBulk) {
          // Bulk simulation: Create slots for the next 4 days matching target weekdays
          let cur = new Date();
          let count = 0;
          let safety = 0;
          while (count < 4 && safety < 30) {
            safety++;
            cur.setDate(cur.getDate() + 1);
            const dayStr = window.getLocalDateString(cur);
            const dow = cur.getDay(); // 0 is Sunday, 6 is Saturday
            
            // Check if weekday matches target
            let match = false;
            if (cleanQuery.includes("weekend")) {
              match = (dow === 0 || dow === 6);
            } else if (cleanQuery.includes("tuesday") && dow === 2) {
              match = true;
            } else if (cleanQuery.includes("thursday") && dow === 4) {
              match = true;
            } else if (cleanQuery.includes("monday") && dow === 1) {
              match = true;
            } else if (cleanQuery.includes("wednesday") && dow === 3) {
              match = true;
            } else if (cleanQuery.includes("friday") && dow === 5) {
              match = true;
            } else if (!cleanQuery.includes("tuesday") && !cleanQuery.includes("thursday") && !cleanQuery.includes("monday") && !cleanQuery.includes("wednesday") && !cleanQuery.includes("friday") && !cleanQuery.includes("weekend")) {
              // Default to standard weekdays (Mon-Fri)
              match = (dow >= 1 && dow <= 5);
            }

            if (match) {
              dateList.push(dayStr);
              count++;
            }
          }
        } else {
          // Single slot simulation
          const date = cleanQuery.includes("tomorrow") ? tomorrow : today;
          dateList.push(date);
        }

        // Build slots array
        const slotsToCreate = [];
        dateList.forEach(d => {
          times.forEach(t => {
            slotsToCreate.push({ date: d, time: t });
          });
        });

        executedAction = {
          type: "CREATE_SLOTS",
          slots: slotsToCreate
        };

        if (isBulk) {
          resultReply = `Generated **${slotsToCreate.length} bulk slots** across the matching dates: ${dateList.join(", ")} at times: **${times.join(", ")}**.`;
        } else {
          resultReply = `Created a new available slot on **${dateList[0]}** at **${times[0]}**.`;
        }
        nextChips = ["📊 Show slot statistics", "🧹 Clear all slots"];
      } 
      else if (cleanQuery.includes("clear") || cleanQuery.includes("delete all") || cleanQuery.includes("empty")) {
        executedAction = { type: "CLEAR_SLOTS" };
        resultReply = "Cleared all slots successfully! The calendar is now completely empty.";
        nextChips = ["➕ Create slots for tomorrow"];
      } 
      else if (cleanQuery.includes("reschedule") || cleanQuery.includes("move") || cleanQuery.includes("change")) {
        const booked = slots.find(s => s.booked);
        const vacant = slots.find(s => !s.booked);
        if (!booked) {
          resultReply = "There are no active booked slots to reschedule in the database.";
        } else if (!vacant) {
          resultReply = "There are no vacant slots available to assign this reschedule task.";
        } else {
          executedAction = {
            type: "RESCHEDULE_SLOT",
            originalSlotId: booked.id,
            newSlotId: vacant.id
          };
          resultReply = `🔄 Admin Rescheduled! Transferred **${booked.name}**'s appointment from **${booked.date} • ${booked.time}** to **${vacant.date} • ${vacant.time}** successfully.`;
        }
        nextChips = ["📊 Show slot statistics", "➕ Create slots for tomorrow"];
      }
      else {
        resultReply = "I understand that command conceptually. To execute complex operations, please link a Gemini API key. However, locally I can assist with:<br><br>" +
                      "1. **'show stats'** to view slot bookings.<br>" +
                      "2. **'create slot tomorrow at 15:30'** to generate slots.<br>" +
                      "3. **'clear all slots'** to reset.";
        nextChips = ["📊 Show slot statistics", "➕ Create slots for tomorrow"];
      }
    } 
    else {
      // CUSTOMER FALLBACK ENGINE
      if (cleanQuery.includes("slot") || cleanQuery.includes("available") || cleanQuery.includes("open")) {
        const queryDate = cleanQuery.includes("tomorrow") ? tomorrow : today;
        const availableSlots = slots.filter(s => s.date === queryDate && !s.booked);
        
        if (availableSlots.length === 0) {
          resultReply = `There are no available slots scheduled for **${queryDate === today ? "today" : "tomorrow"}** (${queryDate}). You can visit the Admin Panel to add new slots!`;
        } else {
          const list = availableSlots.map(s => `• **${s.time}**`).join("<br>");
          resultReply = `Here are the available slots for **${queryDate === today ? "today" : "tomorrow"}** (${queryDate}):<br><br>${list}<br><br>` + 
                        `Would you like to book one? (e.g. type *"book slot at ${availableSlots[0].time} for Sarah"*).`;
        }
        nextChips = [`✨ Book slot at ${availableSlots[0]?.time || "10:00"}`, "❓ How do I cancel?"];
      } 
      else if (cleanQuery.includes("book")) {
        // Parse time, name and email
        let time = null;
        const timeMatch = cleanQuery.match(/([0-1]?[0-9]|2[0-3]):[0-5][0-9]/);
        if (timeMatch) time = timeMatch[0];

        let name = "Local Guest";
        const nameMatch = cleanQuery.match(/for\s+([a-z]+)/i);
        if (nameMatch) name = nameMatch[1];

        let email = "guest@example.com";
        const emailMatch = cleanQuery.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
        if (emailMatch) email = emailMatch[0];

        const queryDate = cleanQuery.includes("tomorrow") ? tomorrow : today;
        const matchSlot = slots.find(s => s.date === queryDate && s.time === time && !s.booked);

        let service = "Strategy Consultation";
        if (cleanQuery.includes("audit") || cleanQuery.includes("technical")) {
          service = "Technical System Audit";
        } else if (cleanQuery.includes("ui") || cleanQuery.includes("ux") || cleanQuery.includes("design") || cleanQuery.includes("review")) {
          service = "UI/UX Design Review";
        } else if (cleanQuery.includes("premium") || cleanQuery.includes("support") || cleanQuery.includes("1-on-1")) {
          service = "Premium 1-on-1 Support";
        }

        if (matchSlot) {
          executedAction = {
            type: "BOOK_SLOT",
            slotId: matchSlot.id,
            name: name,
            phone: "555-LOCAL",
            email: email,
            service: service
          };
          resultReply = `🎉 Booking confirmed! I've scheduled the **${time}** slot on **${queryDate}** for **${name}** (Service: **${service}**) and dispatched instant confirmations to **${email}**.`;
          nextChips = ["❓ How do I cancel?", "📅 What slots are open today?"];
        } else {
          const alternative = slots.find(s => !s.booked);
          if (alternative) {
            resultReply = `I couldn't find an open slot at **${time || "that time"}** on ${queryDate}. ` + 
                          `However, we do have a slot available at **${alternative.time}** on **${alternative.date}**. Would you like to book that instead?`;
            nextChips = [`✨ Book slot at ${alternative.time} for Guest` ];
          } else {
            resultReply = "I couldn't locate any available slots to book. Please check the date or ask the admin to publish more slots.";
            nextChips = ["📅 What slots are open today?"];
          }
        }
      } 
      else if (cleanQuery.includes("cancel") || cleanQuery.includes("delete")) {
        const booked = slots.find(s => s.booked);
        if (booked) {
          executedAction = {
            type: "CANCEL_BOOKING",
            slotId: booked.id
          };
          resultReply = `I have cancelled the appointment at **${booked.time}** on **${booked.date}** originally scheduled for **${booked.name}**. The slot is now available for booking again.`;
        } else {
          resultReply = "You don't currently have any active appointments to cancel.";
        }
        nextChips = ["📅 What slots are open today?"];
      } 
      else if (cleanQuery.includes("reschedule") || cleanQuery.includes("move") || cleanQuery.includes("change") || cleanQuery.includes("shift") || cleanQuery.includes("push")) {
        const booked = slots.find(s => s.booked);
        const vacant = slots.find(s => !s.booked);
        
        if (!booked) {
          resultReply = "You don't currently have any active appointments to reschedule. Try booking a slot first!";
        } else if (!vacant) {
          resultReply = "There are no alternative vacant slots available to reschedule your appointment. Please ask the administrator to publish more slots.";
        } else {
          // Attempt to extract target time from query
          let targetTime = vacant.time;
          const timeMatch = cleanQuery.match(/to\s+([0-1]?[0-9]|2[0-3]):[0-5][0-9]/);
          if (timeMatch) {
            const requestedTime = timeMatch[1];
            const matchingVacant = slots.find(s => !s.booked && s.time === requestedTime);
            if (matchingVacant) {
              targetTime = matchingVacant.time;
              executedAction = {
                type: "RESCHEDULE_SLOT",
                originalSlotId: booked.id,
                newSlotId: matchingVacant.id
              };
            } else {
              executedAction = {
                type: "RESCHEDULE_SLOT",
                originalSlotId: booked.id,
                newSlotId: vacant.id
              };
            }
          } else {
            executedAction = {
              type: "RESCHEDULE_SLOT",
              originalSlotId: booked.id,
              newSlotId: vacant.id
            };
          }
          
          const finalTarget = slots.find(s => s && String(s.id) === String(executedAction.newSlotId));
          if (finalTarget) {
            resultReply = `🔄 Appointment Rescheduled! I've successfully transferred your booking from **${booked.time}** on **${booked.date}** to **${finalTarget.time}** on **${finalTarget.date}** for **${booked.name}** and dispatched updated notification receipts.`;
          } else {
            resultReply = `🔄 Appointment Rescheduled! Your booking has been successfully updated.`;
          }
        }
        nextChips = ["📅 What slots are open today?", "❓ How do I cancel?"];
      }
      else {
        resultReply = "Hi! In offline fallback mode, I can help you search and book slots. Try saying:<br><br>" +
                      "1. **'What slots are open today?'**<br>" +
                      "2. **'Book slot at 10:00 for Alex'**<br>" + 
                      "3. **'Cancel my booking'**";
        nextChips = ["📅 What slots are open today?", "❓ How do I cancel?"];
      }
    }

    // Display conversational reply and warning banner
    addMessage("system", resultReply, true);
    
    // Inject API warning banner
    messagesContainer.innerHTML += apiAlert;
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    // Run action if generated
    if (executedAction) {
      await executeDatabaseAction(executedAction);
    }

    // Set chips
    renderChips(nextChips);
  }
})();
