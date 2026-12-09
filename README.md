# Coaching Business Plan Generator

A self-serve lead funnel for coaches: a 17-question quiz turns into a **GPT-generated business diagnosis**, delivered as a branded multi-sheet Excel plan, gated by Stripe, and followed by an automated email sequence.

Built for a coaching client that needed qualified leads without a sales team.

## How it works

```mermaid
flowchart LR
  Q[17-question quiz] --> S[/submit-quiz/]
  S --> AI[GPT: diagnosis + offer<br/>+ revenue + action plan]
  AI --> X[Excel report<br/>8 sheets]
  X --> F[Free snapshot<br/>via email]
  F --> U[Stripe checkout]
  U --> P[Full plan unlocked]
  S --> D[5-email drip<br/>Resend + APScheduler]
```

1. Visitor completes the quiz (also accepts a **Tally** webhook) and enters an email.
2. The answers are classified into one of **three coaching paths** (A/B/C) based on experience, pricing, audience and channels.
3. GPT generates a structured plan: diagnosis, offer, pricing, revenue comparison, marketing channels, competitors, fears and a 90-day action plan.
4. `openpyxl` renders it into a multi-sheet workbook — some rows locked in the free version, fully unlocked after payment.
5. The free snapshot is emailed immediately, then a 5-email drip sequence runs; an abandoned-quiz email fires if they never submit.

## Features

- **Three quiz paths** with different prompts and different workbook layouts.
- **Excel generation from scratch** — styled headers, currency/percent formatting, column widths, locked "teaser" rows.
- **Stripe checkout** with success/cancel handling and a `/payment` gate for downloads.
- **Email automation** — 5-email sequence plus abandoned-quiz recovery, scheduled in-process with APScheduler, sent through Resend, with one-click unsubscribe tokens.
- **Lead tracking** — `/track-start` records quiz starts, `/webhook/tally` accepts an external form source.
- **Free vs paid file separation** — separate `file_id` per submission; the full file is only served after payment.

## Endpoints

| Route | Purpose |
| --- | --- |
| `GET /` , `GET /quiz` | Landing + quiz form |
| `POST /submit-quiz` | Score answers, generate plan, email free snapshot |
| `POST /webhook/tally` | Accept submissions from Tally |
| `GET /download/free/<id>` | Free (locked) workbook |
| `GET /download/<id>` | Full workbook after purchase |
| `POST /create-checkout-session` | Stripe Checkout |
| `GET /success` , `GET /cancel` | Post-payment redirects |
| `GET /unsubscribe/<token>` | One-click unsubscribe |
| `POST /track-start` | Record a started quiz |
| `GET /health` | Health check |

## Stack

`Python` · `Flask` · `OpenAI` · `openpyxl` · `Stripe` · `Resend` · `APScheduler` · `Gunicorn` · Render

## Run locally

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # add the keys below
flask run
```

```env
OPENAI_API_KEY=
STRIPE_SECRET_KEY=
STRIPE_PUBLISHABLE_KEY=
RESEND_API_KEY=
FROM_EMAIL=noreply@yourdomain.com
```

Deploy: `render.yaml` is included (Gunicorn, 120s timeout, secrets as dashboard env vars).

## Notes

- Plans are cached in memory by `file_id`; a restart between generation and download loses the plan. A short-lived object store would be the production fix.
- The quiz copy and prompts are client-specific; the generation pipeline is reusable for any assessment → report funnel.
