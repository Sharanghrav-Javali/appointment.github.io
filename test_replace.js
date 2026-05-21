const fs = require('fs');
const path = require('path');
const bookingJs = fs.readFileSync(path.join(__dirname, 'js', 'booking.js'), 'utf8');

console.log("Length of bookingJs:", bookingJs.length);
const index = bookingJs.indexOf("function renderSlots()");
console.log("Index of 'function renderSlots()':", index);
if (index !== -1) {
  console.log("Surrounding code:");
  console.log(JSON.stringify(bookingJs.substring(index - 50, index + 100)));
} else {
  console.log("Not found!");
}
