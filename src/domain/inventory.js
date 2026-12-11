import { DomainError } from './errors.js';
import { newId, newReference } from './ids.js';
import { Queue } from './waitlistQueue.js';

const MAX_TICKETS_PER_BOOKING = 10;

// ---------- validation helpers ----------
function requireText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new DomainError('VALIDATION', `${field} must be a non-empty string`);
  }
  return value.trim();
}

function requireInt(value, field, min) {
  if (!Number.isSafeInteger(value) || value < min) {
    throw new DomainError('VALIDATION', `${field} must be a whole number >= ${min}`);
  }
  return value;
}

function getEvent(store, eventId) {
  const event = store.events.get(eventId);
  if (!event) throw new DomainError('NOT_FOUND', `event ${eventId} not found`);
  return event;
}

function getTier(event, tierId) {
  const tier = event.tiers.get(tierId);
  if (!tier) throw new DomainError('NOT_FOUND', `tier ${tierId} not found`);
  return tier;
}

const seatsLeft = (tier) => tier.capacity - tier.sold;

// ---------- store ----------
// bookings is keyed by reference, so lookup is O(1).
export function createStore() {
  return { events: new Map(), bookings: new Map() };
}

export function createEvent(store, { name, startsAt }) {
  const cleanName = requireText(name, 'name');
  const date = new Date(startsAt);
  if (Number.isNaN(date.getTime())) {
    throw new DomainError('VALIDATION', 'startsAt must be a valid date');
  }
  const event = {
    id: newId(),
    name: cleanName,
    startsAt: date.toISOString(),
    tiers: new Map(),
  };
  store.events.set(event.id, event);
  return event;
}

// priceCents is a whole number of cents. Never a decimal.
export function addTier(store, eventId, { name, priceCents, capacity }) {
  const event = getEvent(store, eventId);
  const tier = {
    id: newId(),
    name: requireText(name, 'tier name'),
    priceCents: requireInt(priceCents, 'priceCents', 0),
    capacity: requireInt(capacity, 'capacity', 1),
    sold: 0,
    waitlist: new Queue(),
  };
  event.tiers.set(tier.id, tier);
  return tier;
}

export function bookTickets(store, { eventId, tierId, customerName, quantity }) {
  // 1. Validate everything first, so a failure changes nothing.
  const event = getEvent(store, eventId);
  const tier = getTier(event, tierId);
  const name = requireText(customerName, 'customerName');
  requireInt(quantity, 'quantity', 1);
  if (quantity > MAX_TICKETS_PER_BOOKING) {
    throw new DomainError('VALIDATION', `quantity cannot exceed ${MAX_TICKETS_PER_BOOKING}`);
  }
  const available = seatsLeft(tier);
  if (quantity > available) {
    throw new DomainError('SOLD_OUT', `only ${available} seat(s) left in ${tier.name}`);
  }
  const totalCents = tier.priceCents * quantity;
  if (!Number.isSafeInteger(totalCents)) {
    throw new DomainError('VALIDATION', 'total price is too large');
  }

  // 2. Only now change state.
  let reference = newReference();
  while (store.bookings.has(reference)) reference = newReference();
  const booking = {
    id: newId(),
    reference,
    eventId,
    tierId,
    customerName: name,
    quantity,
    totalCents,
    status: 'CONFIRMED',
  };
  tier.sold += quantity;
  store.bookings.set(reference, booking);
  return booking;
}

export function findBookingByReference(store, reference) {
  const booking = store.bookings.get(String(reference).trim().toUpperCase());
  if (!booking) throw new DomainError('NOT_FOUND', `no booking with reference ${reference}`);
  return booking;
}

export function cancelBooking(store, reference) {
  const booking = findBookingByReference(store, reference);
  if (booking.status === 'CANCELLED') {
    throw new DomainError('ALREADY_CANCELLED', `booking ${booking.reference} is already cancelled`);
  }
  const tier = getTier(getEvent(store, booking.eventId), booking.tierId);
  tier.sold -= booking.quantity;
  booking.status = 'CANCELLED';
  return booking;
}

// Only allowed when the tier cannot serve this request right now.
export function joinWaitlist(store, { eventId, tierId, customerName, quantity }) {
  const event = getEvent(store, eventId);
  const tier = getTier(event, tierId);
  const name = requireText(customerName, 'customerName');
  requireInt(quantity, 'quantity', 1);
  if (quantity > MAX_TICKETS_PER_BOOKING) {
    throw new DomainError('VALIDATION', `quantity cannot exceed ${MAX_TICKETS_PER_BOOKING}`);
  }
  if (quantity <= seatsLeft(tier)) {
    throw new DomainError('VALIDATION', 'seats are available, book instead of joining the waitlist');
  }
  const entry = { id: newId(), customerName: name, quantity };
  tier.waitlist.enqueue(entry);
  return entry;
}

// Who is first in line? (undefined if nobody is waiting.)
export function nextInWaitlist(store, eventId, tierId) {
  return getTier(getEvent(store, eventId), tierId).waitlist.peek();
}

export function getSeatsLeft(store, eventId, tierId) {
  return seatsLeft(getTier(getEvent(store, eventId), tierId));
}
