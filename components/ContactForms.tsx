"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { SITE } from "@/lib/site";
import { firstName, isEmail, isPhone, niceDay, post, todayIso } from "@/lib/forms";

export type CarOption = { id: string; label: string; name: string };
type Result = { ok: boolean; title: string; text: string } | null;
const TOPICS = ["Buying a car", "Finance", "Trade-in", "Selling my car", "Something else"];
const TIMES = ["Morning", "Midday", "Afternoon", "Evening"];

// /contact?car=MJ1041 preselects that car; /contact?topic=Finance picks the topic.
function useParam(name: string) {
  const [v, setV] = useState("");
  useEffect(() => { setV(new URLSearchParams(location.search).get(name) || ""); }, [name]);
  return v;
}

function ErrorSummary({ items, onPick }: { items: [string, string][]; onPick: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (items.length) ref.current?.focus(); }, [items]);
  if (!items.length) return null;
  return (
    <div className="notice bad" role="alert" tabIndex={-1} ref={ref}>
      <strong>Check these before sending:</strong>
      <ul>{items.map(([id, msg]) => <li key={id}><a href={"#" + id} onClick={e => { e.preventDefault(); onPick(id); }}>{msg}</a></li>)}</ul>
    </div>
  );
}
function Notice({ result }: { result: Result }) {
  if (!result) return null;
  return <div className={"notice" + (result.ok ? "" : " bad")} role={result.ok ? "status" : "alert"}><strong>{result.title}</strong> {result.text}</div>;
}
const focus = (id: string) => document.getElementById(id)?.focus();

// ---------- Book a test drive ----------
export function LeadForm({ cars }: { cars: CarOption[] }) {
  const pre = useParam("car");
  const [v, setV] = useState({ name: "", phone: "", carId: "", date: "", time: "Morning", msg: "" });
  const [errs, setErrs] = useState<Record<string, boolean>>({});
  const [summary, setSummary] = useState<[string, string][]>([]);
  const [res, setRes] = useState<Result>(null);
  const [busy, setBusy] = useState(false);
  const [minDate, setMinDate] = useState<string>();
  useEffect(() => { setMinDate(todayIso()); }, []);
  useEffect(() => { if (pre && cars.some(c => c.id === pre)) setV(x => ({ ...x, carId: pre })); }, [pre, cars]);

  const rules: Record<string, (x: typeof v) => boolean> = { name: x => !!x.name.trim(), phone: x => isPhone(x.phone) };
  const update = (patch: Partial<typeof v>) => {
    const next = { ...v, ...patch };
    setV(next);
    const key = Object.keys(patch)[0];
    if (errs[key] && rules[key]) setErrs({ ...errs, [key]: !rules[key](next) });
  };
  const blur = (key: string) => { if (rules[key] && String(v[key as keyof typeof v]).trim()) setErrs({ ...errs, [key]: !rules[key](v) }); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const bad = { name: !rules.name(v), phone: !rules.phone(v) };
    setErrs(bad);
    const list: [string, string][] = [];
    if (bad.name) list.push(["l-name", "Enter your name"]);
    if (bad.phone) list.push(["l-phone", "Enter a phone number"]);
    setSummary(list);
    if (list.length) return;
    setBusy(true);
    try {
      await post("/api/leads", { name: v.name.trim(), phone: v.phone.trim(), carId: v.carId, date: v.date, time: v.time, message: v.msg.trim() });
      const car = cars.find(c => c.id === v.carId);
      setRes({ ok: true, title: `Thanks, ${firstName(v.name)}. Your request has been sent.`, text: `${car ? car.name : "A test drive"} on ${niceDay(v.date)}, ${v.time.toLowerCase()}. We’ll call you on ${v.phone.trim()} to confirm.` });
      setV({ name: "", phone: "", carId: "", date: "", time: "Morning", msg: "" });
    } catch (err) {
      setRes({ ok: false, title: "Your request didn’t go through.", text: `${(err as Error).message}. Try again, or call or text ${SITE.phone}.` });
    } finally { setBusy(false); }
  };

  return (
    <form className="form" noValidate onSubmit={submit}>
      <ErrorSummary items={summary} onPick={focus} />
      <div className="row">
        <div className="field">
          <label htmlFor="l-name">Name</label>
          <input id="l-name" autoComplete="name" placeholder="Your name" aria-invalid={!!errs.name} aria-describedby="l-name-err" value={v.name} onChange={e => update({ name: e.target.value })} onBlur={() => blur("name")} />
          <p className="err" id="l-name-err" hidden={!errs.name}>Enter your name</p>
        </div>
        <div className="field">
          <label htmlFor="l-phone">Phone</label>
          <input id="l-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="021 123 4567" aria-invalid={!!errs.phone} aria-describedby="l-phone-err" value={v.phone} onChange={e => update({ phone: e.target.value })} onBlur={() => blur("phone")} />
          <p className="err" id="l-phone-err" hidden={!errs.phone}>Enter a phone number we can call, like 021 123 4567</p>
        </div>
      </div>
      <div className="field">
        <label htmlFor="l-car">Car you’re interested in</label>
        <select id="l-car" value={v.carId} onChange={e => update({ carId: e.target.value })}>
          <option value="">Not sure yet</option>
          {cars.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </div>
      <div className="row">
        <div className="field">
          <label htmlFor="l-date">Preferred day</label>
          <input id="l-date" type="date" min={minDate} value={v.date} onChange={e => update({ date: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="l-time">Time</label>
          <select id="l-time" value={v.time} onChange={e => update({ time: e.target.value })}>{TIMES.map(t => <option key={t}>{t}</option>)}</select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="l-msg">Anything else? <span className="opt">optional</span></label>
        <textarea id="l-msg" rows={3} placeholder="Trade-in details, finance questions" value={v.msg} onChange={e => update({ msg: e.target.value })} />
      </div>
      <button className="btn" type="submit" disabled={busy}>{busy ? "Sending…" : "Request test drive"}</button>
      <Notice result={res} />
    </form>
  );
}

// ---------- Send a message ----------
export function MessageForm({ cars }: { cars: CarOption[] }) {
  const pre = useParam("car");
  const topicParam = useParam("topic");
  const blank = { name: "", phone: "", email: "", method: "Call", topic: "Buying a car", carId: "", msg: "" };
  const [v, setV] = useState(blank);
  const [errs, setErrs] = useState<Record<string, boolean>>({});
  const [summary, setSummary] = useState<[string, string][]>([]);
  const [res, setRes] = useState<Result>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (TOPICS.includes(topicParam)) setV(x => ({ ...x, topic: topicParam })); }, [topicParam]);
  useEffect(() => { if (pre && cars.some(c => c.id === pre)) setV(x => ({ ...x, carId: pre })); }, [pre, cars]);

  const rules: Record<string, (x: typeof v) => boolean> = {
    name: x => !!x.name.trim(),
    phone: x => (x.method === "Email" && !x.phone.trim() ? true : isPhone(x.phone)),
    email: x => (x.method === "Email" ? isEmail(x.email) : !x.email.trim() || isEmail(x.email)),
    msg: x => !!x.msg.trim(),
  };
  const labels: Record<string, string> = { name: "Enter your name", phone: "Enter a phone number", email: "Enter a valid email address", msg: "Write a short message" };
  const update = (patch: Partial<typeof v>) => {
    const next = { ...v, ...patch };
    setV(next);
    // Re-check fields already marked wrong (switching reply method can fix or break phone and email)
    const touched = Object.keys(errs).filter(k => errs[k]);
    if (touched.length) setErrs(Object.fromEntries(Object.keys(errs).map(k => [k, errs[k] && !rules[k](next)])));
  };
  const blur = (key: string) => { if (String(v[key as keyof typeof v]).trim()) setErrs({ ...errs, [key]: !rules[key](v) }); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const bad = Object.fromEntries(Object.keys(rules).map(k => [k, !rules[k](v)]));
    setErrs(bad);
    const list = Object.keys(bad).filter(k => bad[k]).map(k => ["c-" + k, labels[k]] as [string, string]);
    setSummary(list);
    if (list.length) return;
    setBusy(true);
    try {
      await post("/api/messages", { name: v.name.trim(), phone: v.phone.trim(), email: v.email.trim(), method: v.method, topic: v.topic, carId: v.carId, message: v.msg.trim() });
      const how = v.method === "Email" ? `by email at ${v.email.trim()}` : `by ${v.method.toLowerCase()} on ${v.phone.trim()}`;
      setRes({ ok: true, title: `Thanks, ${firstName(v.name)}. Your message has been sent.`, text: `We’ll get back to you ${how}.` });
      setV(blank);
    } catch (err) {
      setRes({ ok: false, title: "Your message didn’t send.", text: `${(err as Error).message}. Try again, or call or text ${SITE.phone}.` });
    } finally { setBusy(false); }
  };

  return (
    <form className="form" noValidate onSubmit={submit}>
      <ErrorSummary items={summary} onPick={focus} />
      <div className="field">
        <label htmlFor="c-name">Name</label>
        <input id="c-name" autoComplete="name" placeholder="Your name" aria-invalid={!!errs.name} aria-describedby="c-name-err" value={v.name} onChange={e => update({ name: e.target.value })} onBlur={() => blur("name")} />
        <p className="err" id="c-name-err" hidden={!errs.name}>Enter your name</p>
      </div>
      <div className="row">
        <div className="field">
          <label htmlFor="c-phone">Phone {v.method === "Email" && <span className="opt">optional</span>}</label>
          <input id="c-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="021 123 4567" aria-invalid={!!errs.phone} aria-describedby="c-phone-err" value={v.phone} onChange={e => update({ phone: e.target.value })} onBlur={() => blur("phone")} />
          <p className="err" id="c-phone-err" hidden={!errs.phone}>Enter a phone number we can call, like 021 123 4567</p>
        </div>
        <div className="field">
          <label htmlFor="c-email">Email {v.method !== "Email" && <span className="opt">optional</span>}</label>
          <input id="c-email" type="email" autoComplete="email" placeholder="you@example.co.nz" aria-invalid={!!errs.email} aria-describedby="c-email-err" value={v.email} onChange={e => update({ email: e.target.value })} onBlur={() => blur("email")} />
          <p className="err" id="c-email-err" hidden={!errs.email}>Enter an email address, like you@example.co.nz</p>
        </div>
      </div>
      <fieldset className="field methods">
        <legend className="label">How should we reply?</legend>
        <div className="seg">
          {["Call", "Text", "Email"].map(m => (
            <label key={m}><input type="radio" name="method" value={m} checked={v.method === m} onChange={() => update({ method: m })} /> {m}</label>
          ))}
        </div>
      </fieldset>
      <div className="row">
        <div className="field">
          <label htmlFor="c-topic">What’s it about?</label>
          <select id="c-topic" value={v.topic} onChange={e => update({ topic: e.target.value })}>{TOPICS.map(t => <option key={t}>{t}</option>)}</select>
        </div>
        <div className="field">
          <label htmlFor="c-car">Car <span className="opt">optional</span></label>
          <select id="c-car" value={v.carId} onChange={e => update({ carId: e.target.value })}>
            <option value="">No particular car</option>
            {cars.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="c-msg">Message</label>
        <textarea id="c-msg" rows={5} maxLength={2000} placeholder="Ask about a car, finance, or tell us about your trade-in" aria-invalid={!!errs.msg} aria-describedby="c-msg-err" value={v.msg} onChange={e => update({ msg: e.target.value })} onBlur={() => blur("msg")} />
        <p className="err" id="c-msg-err" hidden={!errs.msg}>Write a short message</p>
      </div>
      <button className="btn" type="submit" disabled={busy}>{busy ? "Sending…" : "Send message"}</button>
      <Notice result={res} />
    </form>
  );
}
