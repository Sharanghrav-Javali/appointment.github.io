// Mock browser environment
const fs = require('fs');
const path = require('path');

global.window = global;
global.document = {
  getElementById: (id) => {
    console.log(`[DOM] getElementById: ${id}`);
    return {
      id: id,
      value: '',
      classList: {
        add: (cls) => console.log(`[DOM] ClassList ADD to ${id}: ${cls}`),
        remove: (cls) => console.log(`[DOM] ClassList REMOVE from ${id}: ${cls}`),
        toggle: (cls) => console.log(`[DOM] ClassList TOGGLE on ${id}: ${cls}`),
        contains: (cls) => false
      },
      appendChild: (child) => {
        // console.log(`[DOM] appendChild to ${id}`);
      },
      querySelectorAll: (selector) => {
        console.log(`[DOM] querySelectorAll inside ${id}: ${selector}`);
        return [];
      },
      innerHTML: '',
      addEventListener: (event, cb) => {
        console.log(`[DOM] addEventListener on ${id} for ${event}`);
      }
    };
  },
  createElement: (tag) => {
    return {
      tag: tag,
      classList: {
        add: (cls) => {},
        remove: (cls) => {},
        toggle: (cls) => {},
        contains: (cls) => false
      },
      appendChild: (child) => {},
      addEventListener: (event, cb) => {
        if (event === 'click') {
          // Store click handler to simulate click later
          if (!this.clickHandlers) this.clickHandlers = [];
          this.clickHandlers.push(cb);
        }
      },
      style: {}
    };
  },
  querySelectorAll: (selector) => {
    console.log(`[DOM] document.querySelectorAll: ${selector}`);
    return [];
  },
  addEventListener: (event, cb) => {
    console.log(`[DOM] document.addEventListener for ${event}`);
    if (event === 'DOMContentLoaded') {
      global.domContentLoadedCallback = cb;
    }
  },
  body: {
    appendChild: (child) => {
      // console.log(`[DOM] appendChild to body`);
    }
  }
};

// Mock localStorage
const store = {};
global.localStorage = {
  getItem: (key) => store[key] || null,
  setItem: (key, val) => {
    store[key] = val;
  }
};

// Load data.js
const dataCode = fs.readFileSync(path.join(__dirname, 'js', 'data.js'), 'utf8');
eval(dataCode);

// Load booking.js
const bookingCode = fs.readFileSync(path.join(__dirname, 'js', 'booking.js'), 'utf8');
eval(bookingCode);

console.log("Files loaded successfully!");

// Trigger DOMContentLoaded
if (global.domContentLoadedCallback) {
  global.domContentLoadedCallback();
}

console.log("DOMContentLoaded triggered successfully!");
