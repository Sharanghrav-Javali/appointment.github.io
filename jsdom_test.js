const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const htmlContent = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');

// Set up virtual console
const virtualConsole = new VirtualConsole();
virtualConsole.on("log", (...args) => {
  console.log(`[BROWSER LOG]`, ...args);
});
virtualConsole.on("error", (...args) => {
  console.error(`[BROWSER ERROR]`, ...args);
});
virtualConsole.on("warn", (...args) => {
  console.warn(`[BROWSER WARN]`, ...args);
});

console.log("Initializing JSDOM...");

// Read external script files manually to inject them
let dataJs = fs.readFileSync(path.join(__dirname, 'js', 'data.js'), 'utf8');
let bookingJs = fs.readFileSync(path.join(__dirname, 'js', 'booking.js'), 'utf8');
let themeJs = fs.readFileSync(path.join(__dirname, 'js', 'theme.js'), 'utf8');

// Use simple string replacement with more generic patterns
console.log("Replacing code in booking.js...");
bookingJs = bookingJs.replace(
  'function renderSlots() {',
  'function renderSlots() {\n  console.log("[DEBUG RENDER] renderSlots started! dateInput.value =", dateInput.value);'
);

const dom = new JSDOM(htmlContent, {
  runScripts: "outside-only",
  virtualConsole,
  url: "http://localhost/"
});

const { window } = dom;

// Set up localStorage Mock
const store = {};
window.localStorage = {
  getItem: (key) => store[key] || null,
  setItem: (key, val) => { store[key] = val; },
  removeItem: (key) => { delete store[key]; },
  clear: () => { for (const k in store) delete store[k]; }
};

// Bind standard APIs that scripts might expect
window.requestAnimationFrame = (cb) => setTimeout(cb, 0);

console.log("Executing scripts in order...");
try {
  window.eval(dataJs);
  window.eval(bookingJs);
  window.eval(themeJs);
} catch (err) {
  console.error("Error executing scripts:", err);
}

// Print function source
console.log("window.renderSlots source code:");
console.log(window.renderSlots.toString().substring(0, 300));

console.log("window.eval('renderSlots.toString()') source code:");
try {
  console.log(window.eval("renderSlots.toString()").substring(0, 300));
} catch (err) {
  console.error("Error getting renderSlots:", err);
}

// Trigger DOMContentLoaded manually
console.log("Triggering DOMContentLoaded...");
const event = new window.Event("DOMContentLoaded", {
  bubbles: true,
  cancelable: true
});
window.document.dispatchEvent(event);

// Let JSDOM process events
setTimeout(() => {
  console.log("=== SIMULATING CLICK ===");
  // Find calendar day cells
  const cells = window.document.querySelectorAll('.calendar-day-cell:not(.disabled):not(.empty)');
  
  if (cells.length > 0) {
    const firstCell = cells[0];
    console.log(`First active cell text: ${firstCell.textContent}`);
    
    // Simulate click
    const clickEvent = new window.MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      view: window
    });
    firstCell.dispatchEvent(clickEvent);
  }
}, 500);

