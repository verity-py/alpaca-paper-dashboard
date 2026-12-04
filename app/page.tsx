"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, ArrowDownRight, ArrowUpRight, BriefcaseBusiness, Clock3, RefreshCw, ShieldCheck, Wallet } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Position = { symbol: string; qty: string; market_value: string; unrealized_pl: string; unrealized_plpc: string; side: string; current_price: string };
type Order = { id: string; symbol: string; side: string; type: string; status: string; qty: string; filled_avg_price: string | null; submitted_at: string };
type DashboardData = {
  account: { equity: string; cash: string; buying_power: string; portfolio_value: string; last_equity: string; daytrade_count: number; status: string; currency: string };
  positions: Position[];
  orders: Order[];
  history: { timestamp: number[]; equity: number[]; profit_loss: number[]; profit_loss_pct: number[] };
  fetchedAt: string;
  accountMode: string;
};

const money = (value: unknown) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(Number(value || 0));
const pct = (value: unknown) => `${(Number(value || 0) * 100).toFixed(2)}%`;
const shortDate = (stamp: number) => new Date(stamp * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric" });

function Stat({ label, value, sub, icon: Icon, positive }: { label: string; value: string; sub?: string; icon: typeof Wallet; positive?: boolean }) {
  return <section className="stat"><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={17}/></span></div><strong>{value}</strong>{sub && <small className={positive === undefined ? "" : positive ? "green" : "red"}>{sub}</small>}</section>;
}

export default function Home() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/dashboard", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to load Alpaca data");
      setData(result);
      setError("");
      setLastUpdated(new Date(result.fetchedAt));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not connect to Alpaca");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 30 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const chart = useMemo(() => data?.history?.timestamp?.map((t, i) => ({ date: shortDate(t), equity: Number(data.history.equity[i] || 0) })) ?? [], [data]);
  const dayPL = data ? Number(data.account.equity) - Number(data.account.last_equity) : 0;
  const dayPLPct = data && Number(data.account.last_equity) ? dayPL / Number(data.account.last_equity) : 0;
  const totalPositionValue = data?.positions.reduce((sum, p) => sum + Number(p.market_value || 0), 0) ?? 0;

  return <main className="shell">
    <header className="header">
      <div className="brand"><div className="brand-mark"><Activity size={22}/></div><div><div className="brand-name">ALPACA <span>PAPER</span></div><div className="brand-sub">PORTFOLIO OVERVIEW</div></div></div>
      <div className="header-actions"><div className="paper-pill"><span/> PAPER ACCOUNT</div><button className="refresh" onClick={() => { setLoading(true); refresh(); }} disabled={loading}><RefreshCw size={15} className={loading ? "spin" : ""}/> Refresh</button></div>
    </header>

    <section className="welcome"><div><div className="eyebrow">YOUR TRADING ACCOUNT</div><h1>Portfolio <em>overview</em></h1><p>Track your paper account performance and positions in one place.</p></div><div className="updated"><Clock3 size={15}/><span>{lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : "Waiting for account data"}</span></div></section>

    {error && <div className="error"><strong>Connection issue</strong><span>{error}</span>{!data && <small>Add your Alpaca paper API credentials in Vercel → Project Settings → Environment Variables, then redeploy.</small>}</div>}
    {!data && loading ? <div className="loading">Connecting securely to Alpaca paper trading…</div> : data && <>
      <div className="stats-grid">
        <Stat label="TOTAL EQUITY" value={money(data.account.equity)} sub="Current account value" icon={Wallet}/>
        <Stat label="TODAY'S P&L" value={money(dayPL)} sub={`${dayPL >= 0 ? "+" : ""}${pct(dayPLPct)} today`} icon={dayPL >= 0 ? ArrowUpRight : ArrowDownRight} positive={dayPL >= 0}/>
        <Stat label="CASH AVAILABLE" value={money(data.account.cash)} sub="Uninvested cash" icon={BriefcaseBusiness}/>
        <Stat label="BUYING POWER" value={money(data.account.buying_power)} sub="Available to trade" icon={ShieldCheck}/>
      </div>

      <div className="content-grid">
        <section className="panel performance"><div className="panel-heading"><div><div className="eyebrow">ACCOUNT HISTORY</div><h2>Equity performance</h2></div><span className="range">1 MONTH</span></div>
          {chart.length > 0 ? <div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chart} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}><defs><linearGradient id="equityFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#16865b" stopOpacity={0.25}/><stop offset="100%" stopColor="#76e0b0" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 5" stroke="#e5eaf0" vertical={false}/><XAxis dataKey="date" tick={{ fill: "#718096", fontSize: 11 }} axisLine={false} tickLine={false}/><YAxis tickFormatter={(v) => `$${(v / 1000).toFixed(1)}k`} tick={{ fill: "#819099", fontSize: 11 }} axisLine={false} tickLine={false} width={54}/><Tooltip formatter={(v) => money(v)} contentStyle={{ background: "#ffffff", border: "1px solid #d5dce5", borderRadius: 10, color: "#17212f" }}/><Area type="monotone" dataKey="equity" stroke="#16865b" strokeWidth={2.5} fill="url(#equityFill)"/></AreaChart></ResponsiveContainer></div> : <div className="empty-chart">No historical equity data is available yet.</div>}
          <div className="chart-foot"><span>Portfolio value</span><strong>{money(data.account.equity)}</strong></div>
        </section>

        <section className="panel allocation"><div className="panel-heading"><div><div className="eyebrow">CAPITAL DEPLOYMENT</div><h2>Account snapshot</h2></div></div>
          <div className="snapshot-row"><span>Invested value</span><strong>{money(totalPositionValue)}</strong></div><div className="snapshot-row"><span>Cash balance</span><strong>{money(data.account.cash)}</strong></div><div className="snapshot-row"><span>Portfolio status</span><strong className="status">{data.account.status}</strong></div><div className="snapshot-row"><span>Open positions</span><strong>{data.positions.length}</strong></div>
          <div className="note"><ShieldCheck size={16}/><span>Read-only connection. This dashboard cannot place or modify trades.</span></div>
        </section>
      </div>

      <section className="panel table-panel"><div className="panel-heading"><div><div className="eyebrow">CURRENT HOLDINGS</div><h2>Open positions <span className="count">{data.positions.length}</span></h2></div></div>
        {data.positions.length ? <div className="table-wrap"><table><thead><tr><th>ASSET</th><th>QUANTITY</th><th>MARKET VALUE</th><th>UNREALIZED P&L</th><th>RETURN</th></tr></thead><tbody>{data.positions.map(p => <tr key={p.symbol}><td className="symbol">{p.symbol}<small>{p.side}</small></td><td>{Number(p.qty).toLocaleString()}</td><td>{money(p.market_value)}</td><td className={Number(p.unrealized_pl) >= 0 ? "green" : "red"}>{money(p.unrealized_pl)}</td><td className={Number(p.unrealized_plpc) >= 0 ? "green" : "red"}>{pct(p.unrealized_plpc)}</td></tr>)}</tbody></table></div> : <div className="empty">No open positions in your paper account.</div>}
      </section>

      <section className="panel table-panel"><div className="panel-heading"><div><div className="eyebrow">LATEST ACTIVITY</div><h2>Recent orders <span className="count">{data.orders.length}</span></h2></div></div>
        {data.orders.length ? <div className="table-wrap"><table><thead><tr><th>ASSET</th><th>SIDE</th><th>TYPE</th><th>QUANTITY</th><th>STATUS</th><th>SUBMITTED</th></tr></thead><tbody>{data.orders.map(o => <tr key={o.id}><td className="symbol">{o.symbol}</td><td className={o.side === "buy" ? "green" : "red"}>{o.side.toUpperCase()}</td><td>{o.type}</td><td>{Number(o.qty).toLocaleString()}</td><td><span className={`order-status ${o.status}`}>{o.status.replaceAll("_", " ")}</span></td><td>{new Date(o.submitted_at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</td></tr>)}</tbody></table></div> : <div className="empty">No recent orders found.</div>}
      </section>
    </>}

    <footer><span>ALPACA PAPER DASHBOARD</span><span>Automatic refresh every 30 minutes · {lastUpdated ? `Last sync ${lastUpdated.toLocaleString()}` : "Awaiting first sync"}</span></footer>
  </main>;
}
