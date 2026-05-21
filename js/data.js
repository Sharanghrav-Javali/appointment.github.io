// Helper to get local date string (YYYY-MM-DD)
window.getLocalDateString = function(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

function seedDefaultSlots(existingSlots = []) {
  const seeded = [];
  const today = new Date();
  
  // Helper to format date as YYYY-MM-DD in local time
  const formatDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  // Seed today and the next 4 days with morning, afternoon, and evening slots if they are missing
  for (let i = 0; i < 5; i++) {
    const d = new Date();
    d.setDate(today.getDate() + i);
    const dateStr = formatDate(d);
    
    // Check if any slot already exists for this exact date in existingSlots (booked or available)
    const exists = existingSlots.some(s => s && s.date === dateStr);
    if (!exists) {
      // Alternating slots array for visual interest
      const dailyTimes = i % 2 === 0 
        ? ["09:00", "14:00", "19:00"] 
        : ["10:30", "16:00"];
        
      dailyTimes.forEach((time, index) => {
        seeded.push({
          id: Date.now() + i * 100000 + index * 1000 + Math.floor(Math.random() * 1000),
          date: dateStr,
          time: time,
          booked: false,
          name: "",
          phone: "",
          email: "",
          service: "Strategy Consultation"
        });
      });
    }
  }
  return seeded;
}

// Retrieve slots from localStorage (Backward compatibility & offline fallback)
function getSlots() {
  try {
    const val = localStorage.getItem("slots");
    let parsed = [];
    if (val) {
      try {
        const p = JSON.parse(val);
        if (Array.isArray(p)) parsed = p;
      } catch (jsonErr) {
        console.warn("Corrupted slots JSON in localStorage, resetting...", jsonErr);
      }
    }
    
    const todayStr = window.getLocalDateString();
    
    // Smarter Incremental Seeding check: Are any of today or the next 4 days completely empty of slots?
    let needsSeeding = false;
    const today = new Date();
    for (let i = 0; i < 5; i++) {
      const d = new Date();
      d.setDate(today.getDate() + i);
      const dateStr = window.getLocalDateString(d);
      const hasSlotsForDate = parsed.some(s => s && s.date === dateStr);
      if (!hasSlotsForDate) {
        needsSeeding = true;
        break;
      }
    }
    
    if (needsSeeding) {
      const seeded = seedDefaultSlots(parsed);
      if (seeded.length > 0) {
        const merged = [...parsed, ...seeded];
        saveSlots(merged);
        localStorage.setItem("slots_seeded", "true");
        return merged;
      }
    }
    
    return parsed;
  } catch (e) {
    console.error("Error loading slots from localStorage:", e);
    return [];
  }
}

// Save slots to localStorage (Backward compatibility & offline fallback)
function saveSlots(slots) {
  localStorage.setItem("slots", JSON.stringify(slots));
}

// Retrieve notification settings
function getNotificationSettings() {
  const defaultSettings = {
    emailEnabled: false,
    smsEnabled: false,
    emailjsServiceId: "",
    emailjsTemplateId: "",
    emailjsPublicKey: "",
    adminEmail: "",
    smsWebhookUrl: ""
  };
  try {
    return JSON.parse(localStorage.getItem("notification_settings")) || defaultSettings;
  } catch (e) {
    return defaultSettings;
  }
}

// Save notification settings
function saveNotificationSettings(settings) {
  localStorage.setItem("notification_settings", JSON.stringify(settings));
}

/* ======================================================
   STEP 6: SUPABASE CLOUD DATABASE REAL-TIME CONNECTIVITY
====================================================== */

window.supabaseClient = null;
window.supabaseConnected = false;

// Dynamically load Supabase script from CDN
function loadSupabaseScript() {
  return new Promise((resolve) => {
    if (window.supabase) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

// Get Supabase credentials
function getCloudCredentials() {
  return {
    url: localStorage.getItem("supabase_url") || "",
    key: localStorage.getItem("supabase_key") || ""
  };
}

// Save Supabase credentials
function saveCloudCredentials(url, key) {
  localStorage.setItem("supabase_url", url.trim());
  localStorage.setItem("supabase_key", key.trim());
}

// Initialize Supabase Connection
window.initSupabase = async function() {
  const creds = getCloudCredentials();
  if (!creds.url || !creds.key) {
    window.supabaseConnected = false;
    window.supabaseClient = null;
    return false;
  }

  const loaded = await loadSupabaseScript();
  if (!loaded || !window.supabase) {
    console.warn("Supabase CDN failed to load. Operating in offline localStorage mode.");
    window.supabaseConnected = false;
    return false;
  }

  try {
    window.supabaseClient = window.supabase.createClient(creds.url, creds.key, {
      auth: { persistSession: false }
    });
    
    // Test connection with a lightweight fetch on slots table
    const { data, error } = await window.supabaseClient
      .from("slots")
      .select("id")
      .limit(1);

    if (error) throw error;

    window.supabaseConnected = true;
    console.log("🟢 Connected to Supabase Cloud Database! Real-time sync enabled.");
    return true;
  } catch (err) {
    console.error("🔴 Supabase Cloud connection failed:", err.message);
    window.supabaseConnected = false;
    window.supabaseClient = null;
    return false;
  }
};

// Async Read: Retrieve slots from Supabase if online, otherwise localStorage
window.dbGetSlots = async function() {
  if (window.supabaseConnected && window.supabaseClient) {
    try {
      const { data, error } = await window.supabaseClient
        .from("slots")
        .select("*");
      
      if (error) throw error;
      
      const parsed = data || [];
      
      // Smarter Incremental Seeding check on cloud fetched data
      let needsSeeding = false;
      const today = new Date();
      for (let i = 0; i < 5; i++) {
        const d = new Date();
        d.setDate(today.getDate() + i);
        const dateStr = window.getLocalDateString(d);
        const hasSlotsForDate = parsed.some(s => s && s.date === dateStr);
        if (!hasSlotsForDate) {
          needsSeeding = true;
          break;
        }
      }
      
      if (needsSeeding) {
        console.log("🟢 Seeding missing days to Supabase Cloud...");
        const seeded = seedDefaultSlots(parsed);
        if (seeded.length > 0) {
          const merged = [...parsed, ...seeded];
          // Save locally
          saveSlots(merged);
          // Save to Supabase Cloud
          await window.dbSaveSlots(merged);
          return merged;
        }
      }
      
      // Keep local storage in sync
      saveSlots(parsed);
      return parsed;
    } catch (err) {
      console.warn("Supabase Read failed, falling back to local slots:", err.message);
    }
  }
  return getSlots();
};

// Async Write: Save complete slot collection (bulk operations)
window.dbSaveSlots = async function(slots) {
  // Always commit locally first for offline safety
  saveSlots(slots);

  if (window.supabaseConnected && window.supabaseClient) {
    try {
      // For a client-side simple implementation, clean up and re-upsert is safest
      // Or perform a batch upsert. Let's delete existing keys and push the new set, 
      // or perform an upsert directly. Since slots contain unique IDs, upsert is highly efficient!
      if (slots.length === 0) {
        // Clear all slots
        const { error } = await window.supabaseClient
          .from("slots")
          .delete()
          .neq("id", 0); // deletes all entries
        if (error) throw error;
      } else {
        const { error } = await window.supabaseClient
          .from("slots")
          .upsert(slots);
        if (error) throw error;
      }
      return true;
    } catch (err) {
      console.error("Supabase Save failed:", err.message);
      return false;
    }
  }
  return true;
};

// Async Write: Upsert a single slot (atomic booking or reschedule updates)
window.dbUpsertSlot = async function(slot) {
  // Sync locally
  const slots = getSlots();
  const index = slots.findIndex(s => s && String(s.id) === String(slot.id));
  if (index !== -1) {
    slots[index] = slot;
  } else {
    slots.push(slot);
  }
  saveSlots(slots);

  if (window.supabaseConnected && window.supabaseClient) {
    try {
      const { error } = await window.supabaseClient
        .from("slots")
        .upsert(slot);
      if (error) throw error;
      return true;
    } catch (err) {
      console.error("Supabase Single Slot Upsert failed:", err.message);
      return false;
    }
  }
  return true;
};

// Async Write: Delete a single slot
window.dbDeleteSlot = async function(slotId) {
  // Sync locally
  const slots = getSlots().filter(s => s && String(s.id) !== String(slotId));
  saveSlots(slots);

  if (window.supabaseConnected && window.supabaseClient) {
    try {
      const { error } = await window.supabaseClient
        .from("slots")
        .delete()
        .eq("id", slotId);
      if (error) throw error;
      return true;
    } catch (err) {
      console.error("Supabase Slot Delete failed:", err.message);
      return false;
    }
  }
  return true;
};

// Supabase Real-time Subscription Channel Listener
window.subscribeToLiveUpdates = function(callback) {
  if (!window.supabaseConnected || !window.supabaseClient) return null;

  try {
    const channel = window.supabaseClient
      .channel("slots-realtime-channel")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "slots" },
        async (payload) => {
          console.log("⚡ Real-time cloud sync update received:", payload);
          // Re-fetch all slots to make sure everything is in perfect sync
          const latestSlots = await window.dbGetSlots();
          callback(latestSlots);
        }
      )
      .subscribe();
      
    return channel;
  } catch (err) {
    console.error("Supabase subscription error:", err.message);
    return null;
  }
};

/* ======================================================
   REVIEWS & TESTIMONIALS DATA LAYER (localStorage & Supabase sync)
====================================================== */

function getReviews() {
  try {
    return JSON.parse(localStorage.getItem("reviews")) || [];
  } catch (e) {
    return [];
  }
}

function saveReviews(reviews) {
  localStorage.setItem("reviews", JSON.stringify(reviews));
}

// Async Read: Retrieve reviews from Supabase if online, otherwise localStorage
window.dbGetReviews = async function() {
  if (window.supabaseConnected && window.supabaseClient) {
    try {
      const { data, error } = await window.supabaseClient
        .from("reviews")
        .select("*")
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      
      // Keep local storage in sync
      saveReviews(data || []);
      return data || [];
    } catch (err) {
      console.warn("Supabase Reviews read failed (table 'reviews' might not exist yet):", err.message);
    }
  }
  // Return sorted descending reviews
  const localReviews = getReviews();
  localReviews.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  return localReviews;
};

// Async Write: Save/Add a single review
window.dbAddReview = async function(review) {
  // Always commit locally first for offline safety
  const reviews = getReviews();
  reviews.push(review);
  saveReviews(reviews);

  if (window.supabaseConnected && window.supabaseClient) {
    try {
      const { error } = await window.supabaseClient
        .from("reviews")
        .insert([review]);
      if (error) throw error;
      return true;
    } catch (err) {
      console.error("Supabase Review insert failed:", err.message);
      return false;
    }
  }
  return true;
};

// Supabase Real-time Reviews Subscription Channel Listener
window.subscribeToReviewsUpdates = function(callback) {
  if (!window.supabaseConnected || !window.supabaseClient) return null;

  try {
    const channel = window.supabaseClient
      .channel("reviews-realtime-channel")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "reviews" },
        async (payload) => {
          console.log("⚡ Real-time cloud reviews sync update received:", payload);
          const latestReviews = await window.dbGetReviews();
          callback(latestReviews);
        }
      )
      .subscribe();
      
    return channel;
  } catch (err) {
    console.error("Supabase reviews subscription error:", err.message);
    return null;
  }
};

