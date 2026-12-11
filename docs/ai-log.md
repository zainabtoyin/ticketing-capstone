# AI log

## Build 1: Domain core in the terminal

### Entry 1: Generating the domain core

**What I asked:**
I gave the AI the course README, `docs/build-1.md` and the Build 1 prompt from that file. The prompt asked for plain JavaScript (ES modules, Node 22.13+, no outside packages) with these files: `errors.js`, `ids.js`, `waitlistQueue.js`, `inventory.js`, `demo.js` and `benchmark-lookup.js`, plus `demo` and `benchmark` scripts in `package.json`.

**What came back:**
All the requested files, plus `package.json` with `"type": "module"`. The code included:
- a `DomainError` class with a `code`
- `newId()` using `crypto.randomUUID` and `newReference()` using `crypto.randomInt` (a 6-character code like `F9S-YVE`, with confusing characters such as 0/O and 1/I/L removed)
- a linked-list `Queue` with private fields (`#head`, `#tail`, `#size`) and no `array.shift()`
- an inventory module with events, ticket tiers, bookings, cancelling, waitlist joining and a `Map` keyed by booking reference
- a demo script and a benchmark script

**What was wrong, and what I changed:**
When I ran `npm run demo` and `npm run benchmark`, both worked and matched the "Done when" list. I did not find a bug that needed a fix. I did note some choices the AI made that the prompt did not specify:
- `joinWaitlist` refuses to add someone if enough seats are available (they should book instead).
- Each ticket tier has its own waitlist.
- The AI added two helper functions the prompt did not list: `nextInWaitlist` and `getSeatsLeft`.
- `findBookingByReference` throws `NOT_FOUND` when no booking matches.
- `bookTickets` validates everything before changing anything, so a failed booking changes nothing (for example, the `SOLD_OUT` refusal in the demo leaves the seat count unchanged).

I changed nothing, because these choices fit the rules in the prompt.

### Entry 2: Demo output looked incomplete

**What I asked / did:**
I ran `npm run demo` and pasted the output while checking the result.

**What came back:**
In one run, the line `Booked ... Seats left: 0` was missing after the "Chidi books the last seat" step. I ran the demo again and the full output appeared, including Chidi's booking with 0 seats left.

**What was wrong, and what I changed:**
Nothing in the code. The missing line was a copy-paste problem, not a bug, so I made no change. The second run showed everything the milestone requires: the event sells out, Bayo's booking is refused with `SOLD_OUT`, Bayo and Dami join the waitlist, Ada's booking is found by reference, Ada cancels, Bayo is named next in line, and cancelling twice gives `ALREADY_CANCELLED`.

### Entry 3: Benchmark and Big O

**What I asked / did:**
I ran `npm run benchmark`, then doubled `BOOKINGS` from 100,000 to 200,000 as `build-1.md` suggests, and ran it again.

**What came back:**

| Bookings | `Array.find` (500 lookups) | `Map.get` (500 lookups) |
|---|---|---|
| 100,000 | 2376.980 ms | 0.908 ms |
| 200,000 | 7422.587 ms | 0.674 ms |

**What was wrong, and what I understood:**
Nothing was wrong with the code. My answer to "which number grows, and which stays flat?":
- `Array.find` is O(n). It scans the list from the start until it finds a match, so more bookings means more work per lookup. The time grew from about 2.4 seconds to about 7.4 seconds.
- `Map.get` is O(1). It goes straight to the key (through a hash), so the time stayed flat, under 1 ms in both runs.
- Doubling the data should roughly double the `Array.find` time. It grew by about 3 times here, a bit more than I expected. I think this is machine noise, because a larger array may be less cache-friendly. It does not change the conclusion that `Array.find` grows with the data and `Map.get` does not.

This is why the booking store is a `Map` keyed by reference. Finding a booking by its code should not slow down as the number of bookings grows.