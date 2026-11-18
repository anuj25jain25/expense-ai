---
name: ship-it-standards
description: Engineering standards for Ship It With Anuj demo apps (Next.js + TypeScript apps built on camera for a US YouTube audience). Use when creating, changing or reviewing code in this project, before saying a feature is done, and before deploying.
---

# Ship It With Anuj: build standards

These apps are built on camera for a mostly US audience. Code must be clean enough
that a senior engineer would approve it, and simple enough that a beginner can follow it.

## Product rules
- US audience: amounts in USD with `Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })`,
  dates shown as "Nov 12, 2026", US spending categories.
- Mobile first. Every screen must work at 375px wide, because the demo is filmed on an iPhone.
- Plain, friendly UI copy. Buttons say what they do ("Read receipt", "Save").
- Show clear states: empty, loading, error, success. Never a blank screen or a silent failure.

## Code rules
- TypeScript strict mode. No `any`. Validate every external input (uploads, AI replies, localStorage) with Zod.
- Small, focused files. One component per file. Pure helper functions for money math, kept separate so they can be tested.
- Money math in integer cents, never floating-point dollars.
- Server-only code (API keys, AI calls) lives in server routes. Nothing secret is ever sent to the browser.
- Read secrets from environment variables. Keep `.env.local` in `.gitignore` and provide `.env.example` with placeholder values.
- Handle errors with clear messages for the user and useful logs for the developer. Never swallow an error.
- No new dependency unless it clearly saves real work. Prefer what Next.js and the platform already provide.

## AI calls
- Use the official Anthropic SDK (`@anthropic-ai/sdk`) and structured outputs, so the reply always matches a schema.
- Treat the AI's answer as untrusted input: validate it, and double-check numbers (subtotal + tax + tip = total).
- Limit upload size and file types on both the browser and the server.

## Security (show these on camera; they're part of the channel's value)
- Never hard-code an API key. If one appears in code, stop and move it to an env var.
- Protect the deployed app (simple passcode stored in an env var) so strangers can't spend the API budget.
- No personal data in logs.

## Before saying "done"
1. `npm run lint` and `npm run typecheck` (or `tsc --noEmit`) pass.
2. Tests for the money and validation helpers pass.
3. Run the app and try the real flow, including one bad input.
4. Summarize what changed in 3-5 plain sentences a viewer could follow.
