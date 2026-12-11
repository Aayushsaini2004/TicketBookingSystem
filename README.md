# Event Ticket Booking System

A full-stack ticket booking app built for the Incubyte TDD kata: Node.js/TypeScript microservices, MongoDB, and a React + Tailwind single-page app, with an assistant that fills forms and prepares bookings for the user to approve.

## Screenshots

| Events | Booking agent |
|---|---|
| ![Events](docs/screenshots/events.jpg) | ![Booking agent](docs/screenshots/booking-agent.jpg) |

| My bookings | Admin |
|---|---|
| ![My bookings](docs/screenshots/my-bookings.jpg) | ![Admin](docs/screenshots/admin.jpg) |

## Folder layout

```text
backend/    packages/ (shared code), services/ (gateway, auth, event, booking, ai), scripts/
frontend/   React + Tailwind app
docs/       screenshots and test report
```

Run the commands below from the repository root.

## Run it locally

Needs Node.js 22 or newer.

```bash
npm install
cp .env.example .env     # then set JWT_SECRET and INTERNAL_API_KEY
npm run dev              # all backend services (gateway on :4000)
npm run web              # frontend on http://localhost:5173 (second terminal)
npm run seed             # admin account and sample events (third terminal, once)
```

`MONGO_URI` is optional. If unset, `npm run dev` downloads and runs a local MongoDB that keeps its data in `.data/`. To use your own server (for example `docker compose -f backend/docker-compose.yml up -d`), set `MONGO_URI` in `.env`.

The seeded admin is `admin@example.com` / `admin-password` (change with `ADMIN_EMAIL` and `ADMIN_PASSWORD`). These defaults are for local development only.

Set `ANTHROPIC_API_KEY` to have Claude read the text typed to the assistant (`AI_MODEL` overrides the model). Without a key, a rule-based reader is used, so everything still works.

## Tests

```bash
npm test
npm run test:coverage
npm run typecheck
```

The latest results are in [docs/test-report.md](docs/test-report.md). Backend services are well covered; the React pages have only a few component tests, and the Claude adapter has not been run against the live API.

## Architecture

| Part | Responsibility | Database |
|---|---|---|
| gateway | routing and rate limiting | none |
| auth-service | registration, login, JWT | tbs_auth |
| event-service | events, search, seat inventory | tbs_events |
| booking-service | bookings and cancellation | tbs_bookings |
| ai-service | form assistant, recommendations, booking agent | tbs_ai |
| frontend | React single-page app | none |

**Seats are never oversold.** The event service takes seats with one conditional update (enough seats and not started), and each reservation has an id, so retries do not take or return seats twice. The booking service releases the seats if it cannot save the booking.

**The assistant cannot book by itself.** It only extracts values from text. The agent saves a proposal that expires after five minutes; a booking happens only when its owner approves it, and not if the price has changed. Forms are filled, never submitted, by the assistant.

## API

| Method and path | Who |
|---|---|
| POST /api/auth/register, /api/auth/login | anyone |
| GET /api/events, /api/events/search, /api/events/:id | signed in |
| POST /api/events, PUT and DELETE /api/events/:id, POST /api/events/:id/add-seats | admin |
| POST /api/events/:id/book, GET /api/bookings/me, POST /api/bookings/:id/cancel | signed in |
| POST /api/ai/fill, /api/ai/agent, /api/ai/proposals/:id/approve and /reject | signed in |
| GET and PUT /api/ai/preferences, GET /api/ai/recommendations and /api/ai/proposals | signed in |

Prices are in rupees in the API and stored as whole paise.

## Decisions and limitations

- An event with bookings cannot be deleted.
- Splitting events and bookings into two services means no single transaction. If the booking service stopped between reserving seats and saving the booking, those seats would stay reserved; a clean-up job for this is not built.
- Rate limiting is in memory, so it applies per gateway instance.
- The session token is kept in `localStorage`; there are no refresh tokens.

## My AI Usage

**Tools:** Claude (Claude Code).

**How I used it:** to turn the assessment into a plan and UI mock-ups, and to generate the tests, backend services, React app and this README. I chose the stack, the microservice structure, the assistant features and how commits were made. AI-assisted commits carry a `Co-Authored-By` trailer. Full session history is in `prompts/`.

**Reflection:** _To be written in my own words._
