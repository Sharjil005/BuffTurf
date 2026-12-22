# BuffTurf interview guide

## 1. Explain the project

BuffTurf is a full-stack sports venue discovery and booking platform. Players find venues and reserve time slots, owners manage venues and schedules, and administrators review listings and oversee platform activity.

### A 30-second answer

“BuffTurf is a sports turf booking platform built with React, TypeScript, Express, Prisma and MySQL. Players can search venues, select an available slot and complete a simulated payment. Owners manage their schedules and view bookings, while admins approve listings. One important part of the design is preventing two players from reserving the same slot on the same date.”

Describe your own contributions accurately. If you worked on one feature, name it and explain your decisions.

### A two-minute answer

1. Describe the problem. Manual bookings make availability hard to track.
2. Explain the users. Players, turf owners and administrators each have a workflow.
3. Draw the architecture below and trace one booking through it.
4. Explain one challenge, such as simultaneous reservations or abandoned payments.
5. Finish with a limitation and what you would improve next.

## 2. Architecture

```text
React pages and components
        |
Frontend API modules (Axios)
        |
Express routes and middleware
        |
Controllers
        |
Services and business rules
        |
Prisma ORM
        |
MySQL
```

The frontend lives in `frontend/src`. Start at `App.tsx` for routes, then follow `pages`, `components` and `services/api`. Context providers hold shared user and notification state.

The backend starts at `backend/src/index.ts`. Route modules connect URLs to controllers. Controllers translate HTTP requests and responses. Services implement operations such as booking and venue updates. Zod schemas validate input. `backend/prisma/schema.prisma` defines the database models.

## 3. Follow a booking

1. The player opens `TurfDetail.tsx` and requests availability through `services/api/timeSlot.ts`.
2. The API returns the weekly slots for that date, including whether they are booked or have started.
3. `BookingModal.tsx` submits the turf, slot, sport and date to the booking endpoint.
4. `booking.service.ts` checks the venue and sport, validates the date and locks the slot during creation.
5. A pending booking holds a unique `activeKey` formed from the slot ID and date. MySQL enforces uniqueness.
6. The checkout flow uses a mock payment provider. A successful payment confirms an unexpired pending booking.
7. Pending holds expire after 15 minutes. Cleanup runs periodically and relevant requests also release expired holds.
8. After the session ends, the owner can mark it completed. Players can then review completed bookings.

Schedules use Indian Standard Time. Booking dates are stored as date-only values. The time helpers are in `backend/src/utils/bookingClock.ts`.

## 4. Understand the data

| Model | Purpose |
| --- | --- |
| User | Player, owner or administrator |
| Turf | Venue belonging to an owner |
| Sport / TurfSport | Supported sports and their venue relationships |
| Facility / TurfFacility | Amenities and their venue relationships |
| TimeSlot | Recurring weekday, start/end time and price |
| Booking | A player's reservation for a slot and date |
| Payment | Mock payment record associated with a booking |
| Review | Rating and feedback associated with a booking |
| Favorite | Saved venue for a user |
| Notification / Complaint | Activity messages and support requests |

A turf has many slots. A slot can have bookings on different dates. A booking has at most one payment and one review. The booking stores its total price. Slot times cannot be edited or deleted once they have booking history.

## 5. Explain the engineering decisions

### Why a unique booking key?

Two requests can both see an available slot before either writes a booking. The unique key lets the database reject the duplicate. The API returns a conflict and the player can choose another slot.

### Why transactions?

An operation may require several writes. A turf update replaces its sport and facility relationships inside a transaction so a failed write does not leave half the update applied. Booking and payment state changes also use conditional updates or row locks to coordinate concurrent requests.

### Why expire pending bookings?

A player may close checkout. Expiration releases the slot so someone else can reserve it. A production system would also need to reconcile real payment events and handle refunds.

### How does discovery work?

`turfDiscovery.service.ts` computes starting prices and average ratings in MySQL, applies filters and sorting, and returns one page. The service fetches images and sports for the selected venues. Stable ID ordering breaks ties.

### Why separate layers?

Routes define endpoints, controllers handle HTTP, and services contain business rules. Separating these responsibilities makes a change easier to locate and test.

## 6. Practice tracing a request

Open these files in order and explain each step aloud:

1. `frontend/src/components/booking/BookingModal.tsx`
2. `frontend/src/services/api/booking.ts`
3. `backend/src/routes/booking.routes.ts`
4. `backend/src/validators/booking.validator.ts`
5. `backend/src/controllers/booking.controller.ts`
6. `backend/src/services/booking.service.ts`
7. `backend/prisma/schema.prisma`

Then follow checkout in `payment.service.ts` and the owner completion flow in `ownerDashboard.service.ts`.

## 7. Run and test locally

Follow the environment and database setup in the root README. In separate terminals:

```powershell
Set-Location backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run dev
```

```powershell
Set-Location frontend
npm install
npm run dev
```

Use a development database for setup. Seeding can replace existing data, so inspect the seed script before running it.

```powershell
Set-Location backend
npm run build
npm test
```

The clock tests run immediately. The integration suite is skipped unless `TEST_DATABASE_URL` points to a separate, migrated MySQL test database. It creates and removes its own test fixtures. Set the variable in your terminal before running `npm test`, then clear it afterward. Keep credentials out of commits.

```powershell
Set-Location frontend
npm run build
npm run lint
```

## 8. Interview questions to rehearse

**What was the hardest part?** Describe the simultaneous booking scenario, why checking availability alone is insufficient, and how the unique key resolves the race.

**What happens when checkout is abandoned?** The pending hold expires after 15 minutes and releases the slot.

**What happens when a database write fails?** A transaction rolls back related writes. The API reports an error so the caller can retry or correct the input.

**What would you improve for production?** The current payment provider is simulated. Real payments need provider integration, reconciliation and refunds. Venue-specific time zones and more database integration testing are also useful improvements.

**How did you test it?** Explain the clock unit tests, build and lint checks, and the MySQL integration scenarios. State whether you actually ran the integration suite.

**How would you add a feature?** Start with the user flow, identify the API and data changes, add validation and service logic, connect the UI, then test success and failure cases.

## 9. Seven practice sessions

1. Explain the problem, roles and architecture in your own words.
2. Draw the model relationships and trace a booking.
3. Explain React state, effects, routing and API calls using `TurfDetail.tsx`.
4. Trace an Express request through validation, controller and service.
5. Explain transactions, unique keys, expiry and payment states.
6. Practice a small change on a branch, run tests and review its diff.
7. Give the two-minute introduction and answer the questions above without reading.

For each answer, use the structure **problem, decision, result, limitation**. Be ready to open the relevant file and explain the code you wrote.
