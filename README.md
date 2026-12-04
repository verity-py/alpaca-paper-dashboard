# Alpaca Paper Dashboard

A read-only Next.js dashboard for one Alpaca **paper-trading** account.

## Features
- Account equity, cash, buying power, and daily profit/loss
- One-month equity history chart
- Open positions and latest orders
- Manual refresh and automatic browser refresh every 30 minutes
- Server-side Alpaca credentials; no trading actions

## Deploy to Vercel
1. In Vercel, choose **Add New → Project** and import this private GitHub repository.
2. Add the environment variables below in **Project Settings → Environment Variables**.
3. Deploy the project.

| Variable | Required | Value |
|---|---:|---|
| `ALPACA_API_KEY` | Yes | Your Alpaca paper API key |
| `ALPACA_SECRET_KEY` | Yes | Your Alpaca paper secret key |
| `ALPACA_BASE_URL` | No | `https://paper-api.alpaca.markets` |

**Use Paper Trading credentials only.** Never add keys to browser code, commit them to Git, or use `NEXT_PUBLIC_` variable names.

## Local development
```bash
npm install
cp .env.example .env.local
npm run dev
```
Fill in `.env.local` with paper credentials.

## Refresh
The dashboard fetches current data on page load and every 30 minutes while open. A manual refresh is also available. No Vercel Cron schedule is required for this refresh behavior.
