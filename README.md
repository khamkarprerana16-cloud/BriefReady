# BriefReady

Paste a client's project request and get an editable brief that separates **Confirmed**, **Unclear** and **Missing** points.

Team CodeStorm: Prerana and Mohini. MeetAndHack Hackathon by BuildX.

## Features
- Original wording shown beside the review, with quote highlighting
- Editable brief, deliverables checklist and prioritised client questions, with copy buttons
- **Verified evidence:** a Confirmed point is downgraded if its quote is not in the request
- **Client reply loop:** paste an answer and see what changed
- **Conflict and scope-risk flags**
- Basic checks still work if the AI is unavailable

## Run it
Needs Node.js 20.9 or newer.

    npm install
    cp .env.example .env.local    # then add your Gemini API key
    npm run dev                   # open http://localhost:3000
    npm test

## How it works
1. The browser hides emails and phone numbers.
2. `app/api/analyze` sends the text to Gemini. The API key stays on the server.
3. `lib/gemini.ts` validates the reply with Zod.
4. `lib/quotes.ts` checks every quote against the request.
5. `lib/rules.ts` flags vague words, missing decisions and conflicts.
6. `lib/brief.ts` writes the brief using confirmed points only.

## Privacy and security
- No accounts or database. The draft is saved only in your browser (use Clear to delete it).
- Gemini's free tier may use submitted text to improve Google products. Do not paste private information. Names are not hidden automatically.
- Pasted text is treated as data, inputs are length-limited, and requests are rate-limited.

## Accessibility
Labelled fields, keyboard-usable buttons, and status shown with symbols and words as well as colour. Not yet tested with a screen reader.

## Known limitations
- The AI can miss or mislabel points. A matching quote does not prove it was understood correctly.
- Conflict detection covers only a few patterns (dates, page counts, scope and budget).
- Without the AI, only vague words and missing decisions are found.
- The rate limit is basic and resets when the server restarts.

## Roadmap
Better Hindi/Hinglish support, PDF export, more conflict checks.

## Disclosure
Code and documentation were written with substantial help from an AI assistant (Claude). The product uses the Gemini API, Next.js, React, Tailwind CSS, Zod and Vitest.
