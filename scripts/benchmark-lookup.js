import { performance } from 'node:perf_hooks';

const BOOKINGS = 100_000; // try doubling this
const LOOKUPS = 500;

const list = [];
const map = new Map();
for (let i = 0; i < BOOKINGS; i++) {
  const booking = { reference: `REF-${i}`, customerName: `Customer ${i}` };
  list.push(booking);
  map.set(booking.reference, booking);
}

// Spread the targets evenly across the data.
const targets = [];
const stride = Math.floor(BOOKINGS / LOOKUPS);
for (let i = 0; i < LOOKUPS; i++) targets.push(`REF-${i * stride}`);

let start = performance.now();
for (const ref of targets) list.find((b) => b.reference === ref);
const arrayMs = performance.now() - start;

start = performance.now();
for (const ref of targets) map.get(ref);
const mapMs = performance.now() - start;

console.log(`${LOOKUPS} lookups among ${BOOKINGS.toLocaleString()} bookings`);
console.log(`Array.find: ${arrayMs.toFixed(3)} ms  (O(n): scans the list)`);
console.log(`Map.get:    ${mapMs.toFixed(3)} ms  (O(1): jumps straight to the key)`);
console.log(`Map was about ${Math.round(arrayMs / Math.max(mapMs, 0.001))}x faster`);
