# ✨ Aura Schedule — Premium Slot Booking & AI Assistant Portal

A highly polished, client-side **SaaS Slot Booking Portal** and **Administrative Dashboard** built with glassmorphic modern design systems. Aura Schedule offers bidirectional real-time Supabase cloud sync, automated email/SMS alerts dispatches, dynamic ICS calendar downloads, customer rescheduling portals, and an intelligent **AI Assistant & Admin Copilot** with natural conversational scheduling.

---

## 🎯 Key Features

### 📅 Customer Booking Portal
- **Desktop Split-Pane Layout**: Side-by-side split screen on wide displays featuring a custom calendar on the left and available time blocks on the right for instant scrolling-free coordination.
- **Circular Density Calendar**: A visual date-picker showing calendar vacancies at a glance through pulsing indicator dots under scheduled days.
- **Time-Block Categories**: Available slots are dynamically categorized into **Morning 🌅 (9:00 - 12:00)**, **Afternoon ☀️ (12:00 - 17:00)**, and **Evening 🌌 (17:00 - 21:00)** sessions.
- **Cascading Entry Animations**: Slot pills animate into view using staggered CSS fade-ins for premium, satisfying transitions.
- **Add-to-Calendar Links**: Confirmations generate universal Google Calendar & Outlook links, alongside standard offline `.ics` calendar files downloaded dynamically in the browser.

### 📊 Administrative Command Center
- **SVG Circular Occupancy Gauge**: Displays slot booking stats dynamically on a custom circular load gauge (*Low, Optimal, or High Load*).
- **Rule-Based Bulk Scheduler**: Allocate slots in bulk across customizable dates, recurring weekdays, and comma-separated times, automatically filtering overlaps and duplicates.
- **Customer Reviews Panel**: Displays star-rating telemetry (`4.8 ★★★★★`) and testimonial feeds, synchronized in real-time.
- **Guided Spotlight Tour**: A zero-dependency circular onboarding spotlight guide that walks new operators step-by-step through the dashboard modules.

### 🔔 Telemetry & Real-time Notification Hub
- **Cloud Telemetry Badges**: Live connection badges displaying `🟢 Connected` (Supabase live cloud sync) or `🟡 Offline` modes.
- **Simulated Notification Feed**: Slide-up smartphone mock frame and SMTP email widget showing actual generated SMS bubbles and HTML confirmation emails in real-time as users book, cancel, or reschedule slots.
- **EmailJS SMTP Integration**: Triggers real-time email receipts sent directly to the client's and operator's inboxes.

### 🤖 Intelligent AI Booking Assistant & Admin Copilot
- **Dual-Engine Model**: Leverages the live **Google Gemini 2.5 Flash API** (with local settings configuration) and falls back to a custom, offline-first NLP regex processor when no API Key is linked.
- **Role-Aware Contexts**: The widget boots as a customer-facing **AI Assistant** on the client page, and as an operations-oriented **AI Copilot** on the Admin dashboard.
- **Atomic Transactions**: Translates conversations (e.g. *"What slots are open today?"*, *"Book Alex tomorrow at 14:00"* or *"Clear all slots"*) into instant local storage updates and cloud updates.

---

## 🏗️ Architecture & Data Layer

Aura Schedule is structured client-side first for absolute offline tolerance and cloud extensibility:

```mermaid
graph TD
    A[Browser UI Client] <-->|Atomic Mutation| B[Unified Data Layer: js/data.js]
    B <-->|Offline Local Storage Cache| C[(localStorage Database)]
    B <-->|Bidirectional Live Postgres Channel| D[(Supabase Real-Time Cloud)]
    
    A -->|User Prompts| E[AI Chat Engine: js/ai.js]
    E -->|JSON Action Parser| B
    E -->|Dual-Engine Fallback| F{Gemini API Key?}
    F -->|Yes| G[Live Gemini 2.5 Flash API]
    F -->|No| H[Smart Offline NLP Simulator]
```

- **Offline-First Synchronization**: Operations commit to browser cache instantly for speed, and synchronize concurrently to Supabase tables when online.
- **Bidirectional Cloud Sync**: Connects standard Postgres CDC (Change Data Capture) subscription channels to auto-refresh slots, occupancy gauges, and feedback logs across separate browsers in real-time.
- **Out-of-Box Seeding**: Automatically generates a 5-day schedule of vacant slots across morning, afternoon, and evening grids for first-time visitors.

---

## 📁 File Structure

```bash
├── index.html          # Symmetrical Customer Portal, My Bookings Portal, and AI Assistant
├── admin.html          # Symmetrical Admin Console, Bulk Scheduler, Gauges, and Copilot
├── css/
│   └── style.css       # Premium HSL Design tokens, glassmorphic mesh variables, and keyframe animations
├── js/
│   ├── data.js         # Unified CRUD controller, auto-seeder, and Supabase connections
│   ├── booking.js      # Customer portal loops, timezone parser, and alerts dispatchers
│   ├── admin.js        # Admin loops, circular SVG calculations, and onboarding tours
│   ├── theme.js        # Light/Dark dynamic theme synchronizer
│   └── ai.js           # Gemini API caller, local NLP simulator, and action executors
├── package.json        # Developer scripts and browser hot-reload packages
├── .gitignore          # Git exclusion filter (IDE, OS cache, credentials)
└── LICENSE             # Permissive MIT Open-source License
```

---

## 🚀 Quick Start (Local Development)

### Prerequisites
Ensure you have [Node.js](https://nodejs.org/) installed to run the development server.

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/aura-schedule.git
cd aura-schedule
```

### 2. Install Development Dependencies
```bash
npm install
```

### 3. Launch with Live Hot-Reloading
```bash
npm start
```
This boots a zero-config dev server on `http://localhost:3000` (or `http://localhost:8080`) that automatically refreshes pages in real-time as you modify HTML, CSS, or JS files.

---

## ☁️ Connecting Supabase Cloud (Live Sync)

To activate bidirectional database sync across multiple computers, link your free Supabase instance:

1. Create a free account at [Supabase](https://supabase.com/).
2. Create a new project and navigate to the **SQL Editor**.
3. Create the `slots` and `reviews` tables:
   ```sql
   -- Slots Database Table
   create table slots (
     id bigint primary key,
     date date not null,
     time text not null,
     booked boolean default false,
     name text default '',
     phone text default '',
     email text default ''
   );

   -- Customer Reviews Table
   create table reviews (
     id uuid default gen_random_uuid() primary key,
     name text not null,
     rating integer not null,
     comment text,
     created_at timestamp with time zone default timezone('utc'::text, now()) not null
   );

   -- Enable Real-time for both tables
   alter publication supabase_realtime add table slots;
   alter publication supabase_realtime add table reviews;
   ```
4. Open the **✨ Cloud Database Sync Console** in your administrative dashboard (`admin.html`).
5. Copy/paste your Supabase **Project URL** and **Anon API Key** from the Project API Settings.
6. Click **Save Cloud Credentials** and click **Migrate Offline Cache to Cloud** to push your local database cache into the cloud!

---

## 🛠️ Technology Stack
- **Core**: Vanilla HTML5, Vanilla JavaScript (ES6+), SVG Telemetry Gauges.
- **Styling**: Modern CSS3 (Backdrop Blurs, Color-Shift Mesh Glows, Flexbox/Grid Splits, HSL variables).
- **Backend & Real-time**: [Supabase UMD Client CDN](https://supabase.com/docs/guides/database/postgres/realtime).
- **AI Model**: [Google Gemini 2.5 Flash API](https://ai.google.dev/gemini-api/docs).
- **Integrations**: [EmailJS](https://www.emailjs.com/) client-side SMTP.

---

## 📄 License
This project is licensed under the permissive open-source **MIT License** - see the [LICENSE](LICENSE) file for details.
