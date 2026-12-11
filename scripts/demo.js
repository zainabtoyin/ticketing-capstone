import {
  createStore, createEvent, addTier, bookTickets, cancelBooking,
  findBookingByReference, joinWaitlist, nextInWaitlist, getSeatsLeft,
} from '../src/domain/inventory.js';
import { DomainError } from '../src/domain/errors.js';

const money = (cents) => `$${(cents / 100).toFixed(2)}`; // display only; stored as cents
const step = (text) => console.log(`\n== ${text}`);

const store = createStore();
const event = createEvent(store, { name: 'Lagos Jazz Night', startsAt: '2027-03-20T19:00:00Z' });
const tier = addTier(store, event.id, { name: 'General', priceCents: 2500, capacity: 3 });
const left = () => getSeatsLeft(store, event.id, tier.id);

step(`Event "${event.name}" has ${tier.capacity} seats at ${money(tier.priceCents)}`);

step('Ada books 2 seats');
const ada = bookTickets(store, { eventId: event.id, tierId: tier.id, customerName: 'Ada', quantity: 2 });
console.log(`Booked ${ada.reference}, total ${money(ada.totalCents)}. Seats left: ${left()}`);

step('Bayo asks for 2 seats, but only 1 is left');
const bayoRequest = { eventId: event.id, tierId: tier.id, customerName: 'Bayo', quantity: 2 };
try {
  bookTickets(store, bayoRequest);
} catch (err) {
  if (!(err instanceof DomainError)) throw err;
  console.log(`Refused: ${err.code} (${err.message}). Seats left still: ${left()}`);
}

step('Chidi books the last seat: the event sells out');
const chidi = bookTickets(store, { eventId: event.id, tierId: tier.id, customerName: 'Chidi', quantity: 1 });
console.log(`Booked ${chidi.reference}. Seats left: ${left()}`);

step('Bayo and Dami join the waitlist');
joinWaitlist(store, bayoRequest);
joinWaitlist(store, { eventId: event.id, tierId: tier.id, customerName: 'Dami', quantity: 1 });
console.log(`Waitlist size: ${tier.waitlist.size}`);

step(`Look up Ada's booking by reference ${ada.reference}`);
const found = findBookingByReference(store, ada.reference);
console.log(`Found: ${found.customerName}, ${found.quantity} ticket(s), ${found.status}`);

step("Ada cancels, which frees her seats");
cancelBooking(store, ada.reference);
console.log(`Seats left: ${left()}`);
const next = nextInWaitlist(store, event.id, tier.id);
console.log(`Next in line: ${next.customerName} (wants ${next.quantity})`);

step('Cancelling twice is an error');
try {
  cancelBooking(store, ada.reference);
} catch (err) {
  console.log(`Refused: ${err.code}`);
}
