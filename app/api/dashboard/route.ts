import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const baseUrl = (process.env.ALPACA_BASE_URL || "https://paper-api.alpaca.markets").replace(/\/$/, "");

async function alpaca(path: string) {
  const key = process.env.ALPACA_API_KEY;
  const secret = process.env.ALPACA_SECRET_KEY;
  if (!key || !secret) throw new Error("Missing Alpaca credentials. Add ALPACA_API_KEY and ALPACA_SECRET_KEY in Vercel settings.");
  const response = await fetch(`${baseUrl}${path}`, {
    headers: { "APCA-API-KEY-ID": key, "APCA-API-SECRET-KEY": secret },
    cache: "no-store"
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Alpaca returned ${response.status}: ${detail.slice(0, 240)}`);
  }
  return response.json();
}

export async function GET() {
  try {
    const [account, positions, orders, history] = await Promise.all([
      alpaca("/v2/account"),
      alpaca("/v2/positions"),
      alpaca("/v2/orders?status=all&limit=12&direction=desc"),
      alpaca("/v2/account/portfolio/history?period=1M&timeframe=1D&extended_hours=false")
    ]);
    return NextResponse.json({
      account,
      positions,
      orders,
      history,
      fetchedAt: new Date().toISOString(),
      accountMode: "paper"
    }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown dashboard error";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
