"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowSquareOut, Plus } from "@phosphor-icons/react/ssr";
import CarEditor from "./CarEditor";
import { api } from "./api";
import { carUrl, isSold, type Car } from "@/lib/cars";

type Tab = "overview" | "cars" | "leads" | "messages";
type Lead = { id: string; receivedAt: string; name: string; phone: string; car?: string; date?: string; time: string; message: string };
type Message = { id: string; receivedAt: string; name: string; phone?: string; email?: string; topic: string; car?: string; method: string; message: string };
type TopRow = { id: string; name: string; sold: boolean; count: number };
type Metrics = {
  generatedAt: string;
  stock: { inStock: number; value: number; needsPhotos: number; avgDaysListed: number | null; withListDate: number };
  sales: { total: number; thisMonth: number; thisMonthValue: number; last30: number; avgDaysToSell: number | null; withDates: number };
  leads: { today: number; last7: number; total: number };
  messages: { today: number; last7: number; total: number };
  views: { today: number; last7: number; topCars: TopRow[] };
  topEnquired: TopRow[];
};

const money = (n: number) => "$" + Number(n || 0).toLocaleString("en-NZ");
const when = (d: string) => new Date(d).toLocaleString("en-NZ", { timeZone: "Pacific/Auckland", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const plural = (n: number, word: string) => `${n} ${n === 1 ? word : /[^aeiou]y$/.test(word) ? word.slice(0, -1) + "ies" : word + "s"}`;


const FILTERS: Record<string, { label: string; fn: (c: Car) => boolean; none: string }> = {
  all: { label: "All", fn: () => true, none: "No cars." },
  stock: { label: "In stock", fn: c => !isSold(c) && !c.hidden, none: "No cars in stock." },
  sold: { label: "Sold", fn: c => isSold(c), none: "No cars marked sold yet." },
  hidden: { label: "Hidden", fn: c => !!c.hidden, none: "No hidden cars." },
};

export default function AdminApp() {
  const [tab, setTab] = useState<Tab>("overview");
  const [cars, setCars] = useState<Car[] | null>(null);
  const [carsError, setCarsError] = useState("");
  const [inbox, setInbox] = useState<{ leads: Lead[]; messages: Message[] } | null>(null);
  const [inboxError, setInboxError] = useState("");
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [metricsNote, setMetricsNote] = useState("Loading…");
  const [warn, setWarn] = useState<string[]>([]);
  const [toast, setToast] = useState<{ msg: string; err?: boolean } | null>(null);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState("");
  const [editing, setEditing] = useState<Car | null | undefined>(undefined); // undefined = closed, null = new car
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const metricsBusy = useRef(false);

  const say = useCallback((msg: string, err = false) => {
    setToast({ msg, err });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), err ? 6000 : 2600);
  }, []);

  const loadCars = useCallback(async () => {
    try { setCars(await api<Car[]>("/api/admin/cars")); setCarsError(""); }
    catch (err) { setCarsError((err as Error).message); }
  }, []);
  const loadInbox = useCallback(async () => {
    try { setInbox(await api("/api/admin/inbox")); setInboxError(""); }
    catch (err) { setInboxError((err as Error).message); }
  }, []);
  const loadMetrics = useCallback(async () => {
    if (metricsBusy.current) return;
    metricsBusy.current = true;
    try {
      const m = await api<Metrics>("/api/admin/metrics");
      setMetrics(m);
      const t = new Date(m.generatedAt).toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland", hour: "numeric", minute: "2-digit", second: "2-digit" });
      setMetricsNote(`Updated ${t}. Refreshes every minute.`);
    } catch (err) { setMetricsNote(`Couldn’t update: ${(err as Error).message}.`); }
    finally { metricsBusy.current = false; }
  }, []);

  useEffect(() => {
    try { const t = sessionStorage.getItem("mj-admin-tab") as Tab; if (["overview", "cars", "leads", "messages"].includes(t)) setTab(t); } catch {}
    loadCars(); loadInbox(); loadMetrics();
    // On Vercel, warn if the database or photo storage hasn't been connected yet
    api<{ onVercel: boolean; database: boolean; photos: boolean }>("/api/admin/status").then(st => {
      if (!st.onVercel) return;
      setWarn([!st.database && "Upstash Redis from the Vercel Marketplace (saves cars, test drives and messages)", !st.photos && "a public Blob store (saves photos)"].filter(Boolean) as string[]);
    }).catch(() => {});
    // Keep figures and inbox counts current while the page is open and visible
    const refresh = () => { if (document.visibilityState === "visible") { loadMetrics(); loadInbox(); } };
    const timer = setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [loadCars, loadInbox, loadMetrics]);

  const show = (t: Tab) => {
    setTab(t);
    try { sessionStorage.setItem("mj-admin-tab", t); } catch {}
    if (t === "overview") loadMetrics();
  };

  // Mark sold / back in stock, with one tap
  const setStatus = async (car: Car) => {
    const to = isSold(car) ? "available" : "sold";
    setBusyId(car.id);
    try {
      const saved = await api<Car>(`/api/admin/cars/${encodeURIComponent(car.id)}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: to }) });
      setCars(list => (list || []).map(c => (c.id === saved.id ? saved : c)));
      say(to === "sold" ? `Marked ${saved.make} ${saved.model} as sold` : `${saved.make} ${saved.model} is back in stock`);
      loadMetrics();
    } catch (err) { say((err as Error).message, true); }
    finally { setBusyId(""); }
  };

  const onSaved = (saved: Car, isNew: boolean) => {
    setCars(list => (isNew ? [saved, ...(list || [])] : (list || []).map(c => (c.id === saved.id ? saved : c))));
    setEditing(undefined);
    say(isNew ? `Added ${saved.make} ${saved.model} as #${saved.id}` : `Saved ${saved.make} ${saved.model}`);
    loadMetrics();
  };
  const onDeleted = (car: Car) => {
    setCars(list => (list || []).filter(c => c.id !== car.id));
    setEditing(undefined);
    say(`Deleted ${car.make} ${car.model}`);
    loadMetrics();
  };

  const all = cars || [];
  const q = search.trim().toLowerCase();
  const list = all.filter(FILTERS[filter].fn).filter(c => !q || `${c.id} ${c.year} ${c.make} ${c.model} ${c.trim || ""}`.toLowerCase().includes(q));
  const tabs: [Tab, string, number | undefined][] = [
    ["overview", "Overview", undefined],
    ["cars", "Cars", cars?.length],
    ["leads", "Test drives", inbox?.leads.length],
    ["messages", "Messages", inbox?.messages.length],
  ];
  const tel = (p: string) => <a href={`tel:${p.replace(/[^\d+]/g, "")}`}>{p}</a>;

  return (
    <>
      <header className="a-bar">
        <div className="wrap">
          <a className="brand" href="/admin"><b>MJ’S</b><span>AUTO HUB</span> <small>Admin</small></a>
          <nav className="tabs" role="tablist" aria-label="Admin sections">
            {tabs.map(([id, label, n]) => (
              <button key={id} type="button" role="tab" id={`tab-${id}`} aria-controls={`panel-${id}`} aria-selected={tab === id} onClick={() => show(id)}>
                {label} {n != null && <span className="n">{n}</span>}
              </button>
            ))}
          </nav>
          <a className="view-site" href="/" target="_blank" rel="noopener">View website <ArrowSquareOut weight="bold" aria-hidden /></a>
        </div>
      </header>

      <main className="wrap a-main">
        {warn.length > 0 && (
          <div className="storage-warn" role="alert">
            <strong>Storage not connected.</strong> Changes can’t be saved until you add {warn.join(" and ")} to this project in Vercel, then redeploy. The README has step-by-step instructions.
          </div>
        )}

        <section id="panel-overview" role="tabpanel" aria-labelledby="tab-overview" hidden={tab !== "overview"}>
          <div className="ov-head">
            <h1 className="a-h">Overview</h1>
            <p className="ov-updated"><span className="live-dot" aria-hidden />{metricsNote}
              <button type="button" className="linkbtn" onClick={() => { loadMetrics(); loadInbox(); }}>Refresh now</button></p>
          </div>
          {metrics && <Overview m={metrics} />}
        </section>

        <section id="panel-cars" role="tabpanel" aria-labelledby="tab-cars" hidden={tab !== "cars"}>
          <div className="a-toolbar">
            <div className="field grow">
              <label htmlFor="carSearch">Find a car</label>
              <input id="carSearch" type="search" placeholder="Make, model or stock number" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <button type="button" className="btn" onClick={() => setEditing(null)}><Plus weight="bold" aria-hidden />Add a car</button>
          </div>
          <div className="seg-filter" role="group" aria-label="Show">
            {Object.entries(FILTERS).map(([k, f]) => (
              <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>{f.label} <span className="n">{all.filter(f.fn).length}</span></button>
            ))}
          </div>
          <div className="car-list" aria-live="polite">
            {carsError ? <div className="empty-box">Couldn’t load cars. {carsError}.</div>
              : !cars ? <p className="muted">Loading cars…</p>
              : !all.length ? <div className="empty-box">No cars yet. Press <strong>Add a car</strong> to list your first one.</div>
              : !list.length ? <div className="empty-box">{q ? `No cars match “${search.trim()}”.` : FILTERS[filter].none}</div>
              : list.map(c => {
                const pics = c.photos || [];
                const sold = isSold(c);
                return (
                  <div key={c.id} className={"car-row" + (c.hidden ? " is-hidden" : "") + (sold ? " is-sold" : "")}>
                    <div className="thumb">
                      {pics[0]
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={pics[0]} alt="" loading="lazy" />
                        : <span>No photos<i style={{ background: c.color || "#888" }} /></span>}
                    </div>
                    <div>
                      <h3>{`${c.year} ${c.make} ${c.model} ${c.trim || ""}`.trim()}</h3>
                      <div className="meta">
                        <span>#{c.id}</span>
                        <span>{Number(c.km || 0).toLocaleString("en-NZ")} km</span>
                        {sold
                          ? <span className="pill sold">Sold{c.soldAt ? ` ${new Date(c.soldAt).toLocaleDateString("en-NZ", { timeZone: "Pacific/Auckland", day: "numeric", month: "short" })}` : ""}</span>
                          : <span className="pill on">In stock</span>}
                        {c.hidden && <span className="pill off">Hidden</span>}
                        {!sold && !pics.length ? <span className="pill warn">Needs photos</span> : pics.length ? <span>{plural(pics.length, "photo")}</span> : null}
                        {c.featured && <span className="pill feat">Home page</span>}
                        {c.tag && <span className="pill">{c.tag}</span>}
                      </div>
                    </div>
                    <span className="price">{money(c.price)}</span>
                    <div className="row-actions">
                      <button type="button" className="btn ghost" disabled={busyId === c.id} onClick={() => setStatus(c)}>
                        {busyId === c.id ? "Saving…" : sold ? "Back in stock" : "Mark sold"}
                      </button>
                      {!c.hidden && <a className="btn ghost" href={carUrl(c)} target="_blank" rel="noopener">View</a>}
                      <button type="button" className="btn ghost" onClick={() => setEditing(c)}>Edit</button>
                    </div>
                  </div>
                );
              })}
          </div>
        </section>

        <section id="panel-leads" role="tabpanel" aria-labelledby="tab-leads" hidden={tab !== "leads"}>
          <h1 className="a-h">Test-drive requests</h1>
          {inboxError ? <div className="empty-box">Couldn’t load. {inboxError}.</div>
            : !inbox ? <p className="muted">Loading…</p>
            : inbox.leads.length ? (
              <div className="table-wrap"><table className="a-table">
                <thead><tr><th>Received</th><th>Name</th><th>Phone</th><th>Car</th><th>Preferred time</th><th>Message</th></tr></thead>
                <tbody>{inbox.leads.map(l => (
                  <tr key={l.id}><td>{when(l.receivedAt)}</td><td>{l.name}</td><td>{tel(l.phone)}</td><td>{l.car || "Not sure yet"}</td><td>{l.date || "Any day"}, {l.time}</td><td>{l.message}</td></tr>
                ))}</tbody>
              </table></div>
            ) : <div className="empty-box">No test-drive requests yet.</div>}
        </section>

        <section id="panel-messages" role="tabpanel" aria-labelledby="tab-messages" hidden={tab !== "messages"}>
          <h1 className="a-h">Messages</h1>
          {inboxError ? <div className="empty-box">Couldn’t load. {inboxError}.</div>
            : !inbox ? <p className="muted">Loading…</p>
            : inbox.messages.length ? (
              <div className="table-wrap"><table className="a-table">
                <thead><tr><th>Received</th><th>Name</th><th>Contact</th><th>About</th><th>Reply by</th><th>Message</th></tr></thead>
                <tbody>{inbox.messages.map(m => (
                  <tr key={m.id}>
                    <td>{when(m.receivedAt)}</td><td>{m.name}</td>
                    <td>{m.phone && tel(m.phone)}{m.phone && m.email && <br />}{m.email && <a href={`mailto:${m.email}`}>{m.email}</a>}</td>
                    <td>{m.topic}{m.car && <><br /><span className="muted">{m.car}</span></>}</td>
                    <td>{m.method}</td><td>{m.message}</td>
                  </tr>
                ))}</tbody>
              </table></div>
            ) : <div className="empty-box">No messages yet.</div>}
        </section>
      </main>

      {editing !== undefined && <CarEditor car={editing} onClose={() => setEditing(undefined)} onSaved={onSaved} onDeleted={onDeleted} />}
      {toast && <div className={"toast" + (toast.err ? " err" : "")} role="status" aria-live="polite">{toast.msg}</div>}
    </>
  );
}

// ---------- Overview: live figures from the real data ----------
function Tile({ label, value, sub, attention }: { label: string; value: string | number; sub?: string; attention?: boolean }) {
  const words = typeof value === "string" && !/^[$\d]/.test(value); // e.g. "Not enough data yet"
  return (
    <div className={"tile" + (attention ? " attention" : "")}>
      <span className="t-label">{label}</span>
      <strong className={"t-value" + (words ? " t-words" : "")}>{value}</strong>
      {sub && <span className="t-sub">{sub}</span>}
    </div>
  );
}
function CarRank({ title, rows, unit, empty }: { title: string; rows: TopRow[]; unit: string; empty: string }) {
  return (
    <div className="ov-list">
      <h2>{title}</h2>
      {rows.length ? (
        <ol>{rows.map(r => (
          <li key={r.id}><a href={`/car/${encodeURIComponent(r.id)}`} target="_blank" rel="noopener">{r.name}</a>{r.sold && <span className="pill sold">Sold</span>}<span className="ov-n">{plural(r.count, unit)}</span></li>
        ))}</ol>
      ) : <p className="muted">{empty}</p>}
    </div>
  );
}
function Overview({ m }: { m: Metrics }) {
  const avgListed = m.stock.avgDaysListed === null ? "Not enough data yet" : plural(m.stock.avgDaysListed, "day");
  const avgSell = m.sales.avgDaysToSell === null ? "Not enough data yet" : plural(m.sales.avgDaysToSell, "day");
  return (
    <div aria-live="polite">
      <h2 className="ov-h">Stock and sales</h2>
      <div className="tiles">
        <Tile label="In stock" value={m.stock.inStock} sub={`${money(m.stock.value)} total asking price`} />
        <Tile label="Sold this month" value={m.sales.thisMonth} sub={m.sales.thisMonth ? `${money(m.sales.thisMonthValue)} in asking prices` : "None yet this month"} />
        <Tile label="Sold in the last 30 days" value={m.sales.last30} sub={`${m.sales.total} sold in total`} />
        <Tile label="Need photos" value={m.stock.needsPhotos} sub={m.stock.needsPhotos ? "Cars in stock with no photos" : "Every car in stock has photos"} attention={m.stock.needsPhotos > 0} />
      </div>
      <h2 className="ov-h">Customers</h2>
      <div className="tiles">
        <Tile label="Test-drive requests today" value={m.leads.today} sub={`${m.leads.last7} in 7 days, ${m.leads.total} in total`} />
        <Tile label="Messages today" value={m.messages.today} sub={`${m.messages.last7} in 7 days, ${m.messages.total} in total`} />
        <Tile label="Car page views today" value={m.views.today} sub={`${m.views.last7} in the last 7 days`} />
      </div>
      <h2 className="ov-h">Time on the lot</h2>
      <div className="tiles">
        <Tile label="Average time listed" value={avgListed} sub={m.stock.avgDaysListed === null ? "Counted for cars added from now on" : `Across ${plural(m.stock.withListDate, "car")} in stock with a listing date`} />
        <Tile label="Average time to sell" value={avgSell} sub={m.sales.avgDaysToSell === null ? "Shows once a car added from now on is sold" : `Across ${plural(m.sales.withDates, "sold car")}`} />
      </div>
      <div className="ov-lists">
        <CarRank title="Most viewed, last 7 days" rows={m.views.topCars} unit="view" empty="No car pages viewed yet this week." />
        <CarRank title="Most enquiries" rows={m.topEnquired} unit="enquiry" empty="No bookings or messages about a specific car yet." />
      </div>
      <p className="fine">Views count each browser once per car per day and don’t record who visited. Asking-price totals are the listed prices, not the final sale prices.</p>
    </div>
  );
}
