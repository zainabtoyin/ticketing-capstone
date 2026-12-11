import { randomUUID, randomInt } from 'node:crypto';

// No 0/O, 1/I/L: safe to read aloud or copy by hand.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

export function newId() {
  return randomUUID();
}

// Example: "K7M-4QX". Uniqueness is enforced by the store, not here.
export function newReference() {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += ALPHABET[randomInt(ALPHABET.length)];
  }
  return `${code.slice(0, 3)}-${code.slice(3)}`;
}
