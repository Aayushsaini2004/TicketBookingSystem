# Test report

Output of `npm run test:coverage`.

```text

 RUN  v5.1.2 .
      Coverage enabled with v8

stderr | backend/services/ai-service/test/rules.test.ts > rule based extraction > falls back to rules when the model fails
AI extraction failed, using rules: down

 ✓ backend/services/ai-service/test/rules.test.ts > rule based extraction > reads the details of an event 3ms
 ✓ backend/services/ai-service/test/rules.test.ts > rule based extraction > never invents what was not said 1ms
 ✓ backend/services/ai-service/test/rules.test.ts > rule based extraction > reads a booking request 1ms
 ✓ backend/services/ai-service/test/rules.test.ts > rule based extraction > falls back to rules when the model fails 1ms
 ✓ backend/services/gateway/test/gateway.test.ts > gateway routing > sends post /api/auth/login to auth 85ms
 ✓ backend/services/gateway/test/gateway.test.ts > gateway routing > sends get /api/events/search?name=a%20b to events 8ms
 ✓ backend/services/gateway/test/gateway.test.ts > gateway routing > sends post /api/events/1/add-seats to events 4ms
 ✓ backend/services/gateway/test/gateway.test.ts > gateway routing > sends post /api/events/1/book to bookings 4ms
 ✓ backend/services/gateway/test/gateway.test.ts > gateway routing > sends get /api/bookings/me to bookings 3ms
 ✓ backend/services/gateway/test/gateway.test.ts > gateway routing > sends post /api/ai/fill to ai 3ms
 ✓ backend/services/gateway/test/gateway.test.ts > gateway routing > forwards the request body 12ms
 ✓ backend/services/gateway/test/gateway.test.ts > gateway routing > never exposes internal routes 1ms
 ✓ frontend/test/booking-controls.test.tsx > BookControl > books the chosen number of tickets 40ms
 ✓ frontend/test/booking-controls.test.tsx > BookControl > is disabled when Sold out 1ms
 ✓ frontend/test/booking-controls.test.tsx > BookControl > is disabled when Started 1ms
 ✓ frontend/test/booking-controls.test.tsx > canCancel > a confirmed booking for 2026-12-12T13:24:06.851Z: true 0ms
 ✓ frontend/test/booking-controls.test.tsx > canCancel > a confirmed booking for 2026-12-10T13:24:06.852Z: false 0ms
 ✓ frontend/test/booking-controls.test.tsx > canCancel > a cancelled booking for 2026-12-12T13:24:06.851Z: false 0ms
 ✓ backend/services/event-service/test/events.test.ts > access control > requires a signed-in user to list events 18ms
 ✓ backend/services/event-service/test/events.test.ts > access control > forbids a normal user to post /api/events 12ms
 ✓ backend/services/event-service/test/events.test.ts > access control > forbids a normal user to put /api/events/b00000000000000000000009 4ms
 ✓ backend/services/event-service/test/events.test.ts > access control > forbids a normal user to delete /api/events/b00000000000000000000009 2ms
 ✓ backend/services/event-service/test/events.test.ts > creating events > stores an event with a unique id 9ms
 ✓ backend/services/event-service/test/events.test.ts > creating events > rejects a duplicate event code, ignoring case 5ms
 ✓ backend/services/event-service/test/events.test.ts > creating events > rejects a missing name 2ms
 ✓ backend/services/event-service/test/events.test.ts > creating events > rejects an unknown category 2ms
 ✓ backend/services/event-service/test/events.test.ts > creating events > rejects a negative price 2ms
 ✓ backend/services/event-service/test/events.test.ts > creating events > rejects fractional seats 2ms
 ✓ backend/services/event-service/test/events.test.ts > creating events > rejects an unreadable date 1ms
 ✓ backend/services/event-service/test/events.test.ts > listing, updating and deleting > lists only upcoming events, soonest first 9ms
 ✓ backend/services/event-service/test/events.test.ts > listing, updating and deleting > updates the given details only 7ms
 ✓ backend/services/event-service/test/events.test.ts > listing, updating and deleting > rejects an update that takes another event code 6ms
 ✓ backend/services/event-service/test/events.test.ts > listing, updating and deleting > deletes an event 6ms
 ✓ backend/services/event-service/test/events.test.ts > listing, updating and deleting > answers 404 for unknown event b00000000000000000000009 1ms
 ✓ backend/services/event-service/test/events.test.ts > listing, updating and deleting > answers 404 for unknown event not-an-id 1ms
 ✓ backend/services/event-service/test/seats.test.ts > POST /api/events/:id/add-seats > adds seats for an admin 43ms
 ✓ backend/services/event-service/test/seats.test.ts > POST /api/events/:id/add-seats > rejects 0 seats 4ms
 ✓ backend/services/event-service/test/seats.test.ts > POST /api/events/:id/add-seats > rejects -5 seats 3ms
 ✓ backend/services/event-service/test/seats.test.ts > POST /api/events/:id/add-seats > rejects 1.5 seats 3ms
 ✓ backend/services/event-service/test/seats.test.ts > POST /api/events/:id/add-seats > rejects ten seats 2ms
 ✓ backend/services/event-service/test/seats.test.ts > POST /api/events/:id/add-seats > is forbidden for a normal user 3ms
 ✓ backend/services/event-service/test/seats.test.ts > seat reservation (internal) > takes seats and returns the current price 7ms
 ✓ backend/services/event-service/test/seats.test.ts > seat reservation (internal) > does not take seats twice when the same reservation is retried 5ms
 ✓ backend/services/event-service/test/seats.test.ts > seat reservation (internal) > rejects 0 tickets and leaves seats unchanged 3ms
 ✓ backend/services/event-service/test/seats.test.ts > seat reservation (internal) > rejects -1 tickets and leaves seats unchanged 3ms
 ✓ backend/services/event-service/test/seats.test.ts > seat reservation (internal) > rejects 1.5 tickets and leaves seats unchanged 2ms
 ✓ backend/services/event-service/test/seats.test.ts > seat reservation (internal) > rejects 2 tickets and leaves seats unchanged 3ms
 ✓ backend/services/event-service/test/seats.test.ts > seat reservation (internal) > rejects 11 tickets and leaves seats unchanged 4ms
 ✓ backend/services/event-service/test/seats.test.ts > seat reservation (internal) > refuses an event that has already started 3ms
 ✓ backend/services/event-service/test/seats.test.ts > seat reservation (internal) > gives the last seat to exactly one of two simultaneous requests 6ms
 ✓ backend/services/event-service/test/seats.test.ts > seat reservation (internal) > returns released seats only once 6ms
 ✓ backend/services/event-service/test/search.test.ts > GET /api/events/search > filters by name 8ms
 ✓ backend/services/event-service/test/search.test.ts > GET /api/events/search > filters by venue 2ms
 ✓ backend/services/event-service/test/search.test.ts > GET /api/events/search > filters by category 2ms
 ✓ backend/services/event-service/test/search.test.ts > GET /api/events/search > filters by price range 2ms
 ✓ backend/services/event-service/test/search.test.ts > GET /api/events/search > filters by no filters 2ms
 ✓ backend/services/event-service/test/search.test.ts > GET /api/events/search > filters by combined filters 1ms
 ✓ backend/services/event-service/test/search.test.ts > GET /api/events/search > filters by date range, including the whole last day 2ms
 ✓ backend/services/event-service/test/search.test.ts > GET /api/events/search > treats special characters as plain text 4ms
 ✓ backend/services/booking-service/test/booking.test.ts > POST /api/events/:id/book > stores the booking and takes the seats 53ms
 ✓ backend/services/booking-service/test/booking.test.ts > POST /api/events/:id/book > keeps the price paid when the event price changes later 14ms
 ✓ backend/services/booking-service/test/booking.test.ts > POST /api/events/:id/book > rejects 0 tickets without changing seats 5ms
 ✓ backend/services/booking-service/test/booking.test.ts > POST /api/events/:id/book > rejects -1 tickets without changing seats 4ms
 ✓ backend/services/booking-service/test/booking.test.ts > POST /api/events/:id/book > rejects 1.5 tickets without changing seats 3ms
 ✓ backend/services/booking-service/test/booking.test.ts > POST /api/events/:id/book > rejects 2 tickets without changing seats 5ms
 ✓ backend/services/booking-service/test/booking.test.ts > POST /api/events/:id/book > rejects undefined tickets without changing seats 4ms
 ✓ backend/services/booking-service/test/booking.test.ts > POST /api/events/:id/book > rejects more tickets than are available 7ms
 ✓ backend/services/booking-service/test/booking.test.ts > POST /api/events/:id/book > rejects a past event 4ms
 ✓ backend/services/booking-service/test/booking.test.ts > POST /api/events/:id/book > answers 404 for an unknown event 2ms
 ✓ backend/services/auth-service/test/auth.test.ts > POST /api/auth/register > creates a normal user and returns a token 114ms
 ✓ backend/services/auth-service/test/auth.test.ts > POST /api/auth/register > never returns or stores the plain password 65ms
 ✓ backend/services/event-service/test/seats.test.ts > seat reservation (internal) > refuses to delete an event that has reservations 4ms
 ✓ backend/services/event-service/test/seats.test.ts > seat reservation (internal) > cannot be reached without the internal key 3ms
 ✓ backend/services/booking-service/test/booking.test.ts > POST /api/events/:id/book > requires sign-in 1ms
 ✓ backend/services/booking-service/test/booking.test.ts > GET /api/bookings/me > lists only my bookings 8ms
 ✓ backend/services/booking-service/test/booking.test.ts > POST /api/bookings/:id/cancel > cancels and returns the seats 9ms
 ✓ backend/services/booking-service/test/booking.test.ts > POST /api/bookings/:id/cancel > cannot be done twice 13ms
 ✓ backend/services/booking-service/test/booking.test.ts > POST /api/bookings/:id/cancel > is only allowed for the user who booked 9ms
 ✓ backend/services/booking-service/test/booking.test.ts > POST /api/bookings/:id/cancel > is refused once the event has started 9ms
 ✓ backend/services/booking-service/test/booking.test.ts > POST /api/bookings/:id/cancel > answers 404 for an unknown booking 2ms
 ✓ backend/services/auth-service/test/auth.test.ts > POST /api/auth/register > ignores an attempt to register as admin 67ms
 ✓ backend/services/ai-service/test/assistant.test.ts > form filling > returns fields and lists what is still missing 18ms
 ✓ backend/services/ai-service/test/assistant.test.ts > form filling > only lets an admin fill the event form 3ms
 ✓ backend/services/ai-service/test/assistant.test.ts > interests > recommends nothing without consent 15ms
 ✓ backend/services/ai-service/test/assistant.test.ts > interests > ranks events that match my interests first 32ms
 ✓ backend/services/ai-service/test/assistant.test.ts > booking agent > only proposes; nothing is booked until the user approves 12ms
 ✓ backend/services/ai-service/test/assistant.test.ts > booking agent > books once after approval 25ms
 ✓ backend/services/auth-service/test/auth.test.ts > POST /api/auth/register > rejects an email that is already registered, ignoring case 137ms
 ✓ backend/services/auth-service/test/auth.test.ts > POST /api/auth/register > rejects a missing name 2ms
 ✓ backend/services/auth-service/test/auth.test.ts > POST /api/auth/register > rejects an invalid email 2ms
 ✓ backend/services/auth-service/test/auth.test.ts > POST /api/auth/register > rejects a short password 2ms
 ✓ backend/services/ai-service/test/assistant.test.ts > booking agent > refuses approval by another user 10ms
 ✓ backend/services/ai-service/test/assistant.test.ts > booking agent > refuses approval by an expired proposal 8ms
 ✓ backend/services/ai-service/test/assistant.test.ts > booking agent > asks again if the price changed 10ms
 ✓ backend/services/ai-service/test/assistant.test.ts > booking agent > can be declined 6ms
 ✓ backend/services/ai-service/test/assistant.test.ts > booking agent > says so when nothing matches 2ms
 ✓ backend/services/auth-service/test/auth.test.ts > POST /api/auth/login > returns a token for correct credentials 124ms
 ✓ backend/services/auth-service/test/auth.test.ts > POST /api/auth/login > rejects a wrong password with the same message 123ms
 ✓ backend/services/auth-service/test/auth.test.ts > POST /api/auth/login > rejects an unknown email with the same message 64ms

 Test Files  9 passed (9)
      Tests  99 passed (99)
   Start at  18:54:06
   Duration  2.26s (tests 73%, import 18%, environment 4%, transform 4%, worker 1%)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   61.81 |    46.74 |   57.27 |   62.69 |                   
 ...ges/shared/src |   76.47 |    63.63 |   73.33 |   79.54 |                   
  auth.ts          |   94.44 |      100 |     100 |   93.33 | 24                
  config.ts        |   33.33 |        0 |       0 |      50 | 4-6               
  http.ts          |   76.19 |       50 |      80 |      75 | 18-22,33          
 ...ai-service/src |   86.03 |    69.38 |   82.45 |   86.84 |                   
  agent.service.ts |   95.55 |    80.95 |    90.9 |   94.73 | 47,95             
  app.ts           |   89.18 |     37.5 |   81.81 |   94.11 | 47-48             
  catalog.ts       |   85.71 |       80 |     100 |   83.33 | 31-32             
  claude.ts        |       0 |        0 |       0 |       0 | 7-42              
  extractor.ts     |   93.47 |    83.87 |   88.88 |   97.14 | 109               
  ranking.ts       |     100 |    91.66 |     100 |     100 | 31                
 ...th-service/src |   97.14 |       90 |     100 |   96.87 |                   
  ...repository.ts |   91.66 |       75 |     100 |      90 | 50                
 ...ng-service/src |   95.74 |       90 |     100 |   95.23 |                   
  ...ng.service.ts |   91.66 |     87.5 |     100 |      90 | 46-47             
 ...nt-service/src |      97 |    93.61 |     100 |     100 |                   
  event.service.ts |   94.82 |    93.61 |     100 |     100 | 44,84,131         
 ...es/gateway/src |   91.89 |    68.75 |     100 |    90.9 |                   
  app.ts           |   91.89 |    68.75 |     100 |    90.9 | 21-22,46          
 frontend/src      |       0 |        0 |       0 |       0 |                   
  App.tsx          |       0 |        0 |       0 |       0 | 11-38             
  main.tsx         |       0 |      100 |     100 |       0 | 7                 
 ...src/components |   18.18 |    22.85 |      20 |   22.22 |                   
  Buddy.tsx        |       0 |        0 |       0 |       0 | 7-37              
  ui.tsx           |       0 |        0 |       0 |       0 | 6-37              
 frontend/src/lib  |   18.42 |     8.69 |   18.18 |   19.35 |                   
  api.ts           |       0 |        0 |       0 |       0 | 16-38             
  rules.ts         |   77.77 |      100 |      50 |   85.71 | 11                
  useLoad.ts       |       0 |      100 |       0 |       0 | 6-22              
 ...tend/src/pages |       0 |        0 |       0 |       0 |                   
  Admin.tsx        |       0 |        0 |       0 |       0 | 8-110             
  Agent.tsx        |       0 |        0 |       0 |       0 | 9-47              
  Auth.tsx         |       0 |        0 |       0 |       0 | 8-57              
  Bookings.tsx     |       0 |        0 |       0 |       0 | 8-37              
  Events.tsx       |       0 |        0 |       0 |       0 | 9-100             
-------------------|---------|----------|---------|---------|-------------------

=============================== Coverage summary ===============================
Statements   : 61.81% ( 416/673 )
Branches     : 46.74% ( 165/353 )
Functions    : 57.27% ( 126/220 )
Lines        : 62.69% ( 358/571 )
================================================================================
```
