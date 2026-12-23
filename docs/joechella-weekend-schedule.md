# Ticket-page weekend schedule alignment — 8 December 2026

Source: https://joechella.vercel.app, public app bundle `/assets/index-GQwSnjQ9.js`, checked again before publication. Only Friday 11 and Saturday 12 December programme entries were copied: 20 Friday and 12 Saturday activities. The fixture in `tests/fixtures/joechella-weekend-app.json` records the exact public names, start times, durations and spaces used for the comparison.

The ticket page now shows each activity separately with its location and available host details. Notable changes include Somatic Leadership's current title and solo-or-partner guidance, midnight Squish Delish, HIMMAT and JAGWOLF set labels, the 4:30–7pm Saturday balloon window, and one public Emergent Theatre block from 8–10pm. The app currently places the Friday Fire Show in Yoga Shala and Saturday Kizomba in Hemingway Wing; those current locations are reflected rather than earlier planning notes.

Onsite-only breakfast/brunch, production closures/resets, and internal tea-service cues are excluded. Dinner serving hours are explained as paid separately. Two source snack entries have titles indicating 10pm but conflicting structured start times; these are not represented as programme cards. The app is linked for current descriptions and changes. Other days, checkout, pricing and confirmation emails are unchanged.

Verification: all 519 tests pass; full Node 24 webpack production build passes. The source-alignment test checks all 32 programme names, start/end times and locations. Mobile DOM check at 390px found 20/12 cards, no horizontal overflow, no clipped event headings, and the app link. GitNexus is unavailable; inspected the event-section consumers and reviewed the scoped data diff directly.
