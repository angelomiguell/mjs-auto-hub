"use client";
import { useEffect, useState, type FormEvent } from "react";
import { SITE } from "@/lib/site";
import { firstName, isEmail, isPhone, niceDay, post, todayIso } from "@/lib/forms";

type Result = { ok: boolean; title: string; text: string } | null;
type Errors = Record<string, boolean>;

function Notice({ result }: { result: Result }) {
  if (!result) return null;
  return (
    <div className={"notice" + (result.ok ? "" : " bad")} role={result.ok ? "status" : "alert"}>
      <strong>{result.title}</strong> {result.text}
    </div>
  );
}

// Booking a test drive and asking a question, on each car's own page.
export default function CarForms({ carId, carTitle, sold }: { carId: string; carTitle: string; sold: boolean }) {
  // Book a test drive
  const [b, setB] = useState({ name: "", phone: "", date: "", time: "Morning", msg: "" });
  const [bErr, setBErr] = useState<Errors>({});
  const [bRes, setBRes] = useState<Result>(null);
  const [bBusy, setBBusy] = useState(false);
  // Ask a question
  const [a, setA] = useState({ name: "", contact: "", topic: "Buying a car", msg: "" });
  const [aErr, setAErr] = useState<Errors>({});
  const [aRes, setARes] = useState<Result>(null);
  const [aBusy, setABusy] = useState(false);
  const [minDate, setMinDate] = useState<string>();

  useEffect(() => { setMinDate(todayIso()); }, []);
  // "Ask about finance for this car" picks the Finance topic
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-topic]");
      if (el?.dataset.topic) setA(x => ({ ...x, topic: el.dataset.topic! }));
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  const bRules = { name: (v: typeof b) => !!v.name.trim(), phone: (v: typeof b) => isPhone(v.phone) };
  const aRules = {
    name: (v: typeof a) => !!v.name.trim(),
    contact: (v: typeof a) => isPhone(v.contact) || isEmail(v.contact),
    msg: (v: typeof a) => !!v.msg.trim(),
  };

  const book = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const errs = { name: !bRules.name(b), phone: !bRules.phone(b) };
    setBErr(errs);
    const first = Object.keys(errs).find(k => errs[k as keyof typeof errs]);
    if (first) { document.getElementById("b-" + first)?.focus(); return; }
    setBBusy(true);
    try {
      await post("/api/leads", { name: b.name.trim(), phone: b.phone.trim(), carId, date: b.date, time: b.time, message: b.msg.trim() });
      setBRes({ ok: true, title: `Thanks, ${firstName(b.name)}. Your request has been sent.`, text: `${carTitle} on ${niceDay(b.date)}, ${b.time.toLowerCase()}. We’ll call you on ${b.phone.trim()} to confirm.` });
      setB({ name: "", phone: "", date: "", time: "Morning", msg: "" });
    } catch (err) {
      setBRes({ ok: false, title: "Your request didn’t go through.", text: `${(err as Error).message}. Try again, or call or text ${SITE.phone}.` });
    } finally { setBBusy(false); }
  };

  const ask = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const errs = { name: !aRules.name(a), contact: !aRules.contact(a), msg: !aRules.msg(a) };
    setAErr(errs);
    const first = Object.keys(errs).find(k => errs[k as keyof typeof errs]);
    if (first) { document.getElementById("a-" + first)?.focus(); return; }
    const email = isEmail(a.contact);
    setABusy(true);
    try {
      await post("/api/messages", { name: a.name.trim(), phone: email ? "" : a.contact.trim(), email: email ? a.contact.trim() : "", method: email ? "Email" : "Call", topic: a.topic, carId, message: a.msg.trim() });
      setARes({ ok: true, title: `Thanks, ${firstName(a.name)}. Your question has been sent.`, text: `We’ll reply ${email ? "by email" : "by phone"} to ${a.contact.trim()}.` });
      setA({ name: "", contact: "", topic: a.topic, msg: "" });
    } catch (err) {
      setARes({ ok: false, title: "Your question didn’t send.", text: `${(err as Error).message}. Try again, or call or text ${SITE.phone}.` });
    } finally { setABusy(false); }
  };

  // Re-check a field as it's corrected, and when leaving it if something was typed
  const recheck = <T,>(rules: Record<string, (v: T) => boolean>, errs: Errors, setErrs: (e: Errors) => void, next: T, key: string, onBlur = false) => {
    if (errs[key] || (onBlur && String((next as Record<string, string>)[key]).trim())) setErrs({ ...errs, [key]: !rules[key](next) });
  };

  return (
    <section className={"cp-section cp-forms" + (sold ? " single" : "")} aria-label={sold ? "Ask us" : "Book or ask"}>
      {!sold && (
        <form className="form panel-form" id="book" noValidate onSubmit={book}>
          <div>
            <h2>Book a test drive</h2>
            <p className="fine">We’ll call to confirm and have the car ready when you arrive.</p>
          </div>
          <div className="row">
            <div className="field">
              <label htmlFor="b-name">Name</label>
              <input id="b-name" autoComplete="name" placeholder="Your name" aria-invalid={!!bErr.name} aria-describedby="b-name-err" value={b.name}
                onChange={e => { const n = { ...b, name: e.target.value }; setB(n); recheck(bRules, bErr, setBErr, n, "name"); }}
                onBlur={() => recheck(bRules, bErr, setBErr, b, "name", true)} />
              <p className="err" id="b-name-err" hidden={!bErr.name}>Enter your name</p>
            </div>
            <div className="field">
              <label htmlFor="b-phone">Phone</label>
              <input id="b-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="021 123 4567" aria-invalid={!!bErr.phone} aria-describedby="b-phone-err" value={b.phone}
                onChange={e => { const n = { ...b, phone: e.target.value }; setB(n); recheck(bRules, bErr, setBErr, n, "phone"); }}
                onBlur={() => recheck(bRules, bErr, setBErr, b, "phone", true)} />
              <p className="err" id="b-phone-err" hidden={!bErr.phone}>Enter a phone number we can call</p>
            </div>
          </div>
          <div className="row">
            <div className="field">
              <label htmlFor="b-date">Preferred day</label>
              <input id="b-date" type="date" min={minDate} value={b.date} onChange={e => setB({ ...b, date: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="b-time">Time</label>
              <select id="b-time" value={b.time} onChange={e => setB({ ...b, time: e.target.value })}>
                {["Morning", "Midday", "Afternoon", "Evening"].map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="b-msg">Anything else? <span className="opt">optional</span></label>
            <textarea id="b-msg" rows={2} placeholder="Trade-in details, finance questions" value={b.msg} onChange={e => setB({ ...b, msg: e.target.value })} />
          </div>
          <button className="btn" type="submit" disabled={bBusy}>{bBusy ? "Sending…" : "Request test drive"}</button>
          <Notice result={bRes} />
        </form>
      )}

      <form className="form panel-form" id="ask" noValidate onSubmit={ask}>
        <div>
          <h2>{sold ? "Want one like this?" : "Ask about this car"}</h2>
          <p className="fine">{sold
            ? "Tell us what you’re looking for and your budget, and we’ll let you know when something similar comes in."
            : "History, extras, finance or trade-in: we’ll get back to you."}</p>
        </div>
        <div className="row">
          <div className="field">
            <label htmlFor="a-name">Name</label>
            <input id="a-name" autoComplete="name" placeholder="Your name" aria-invalid={!!aErr.name} aria-describedby="a-name-err" value={a.name}
              onChange={e => { const n = { ...a, name: e.target.value }; setA(n); recheck(aRules, aErr, setAErr, n, "name"); }}
              onBlur={() => recheck(aRules, aErr, setAErr, a, "name", true)} />
            <p className="err" id="a-name-err" hidden={!aErr.name}>Enter your name</p>
          </div>
          <div className="field">
            <label htmlFor="a-contact">Phone or email</label>
            <input id="a-contact" autoComplete="tel" placeholder="021 123 4567 or you@example.co.nz" aria-invalid={!!aErr.contact} aria-describedby="a-contact-err" value={a.contact}
              onChange={e => { const n = { ...a, contact: e.target.value }; setA(n); recheck(aRules, aErr, setAErr, n, "contact"); }}
              onBlur={() => recheck(aRules, aErr, setAErr, a, "contact", true)} />
            <p className="err" id="a-contact-err" hidden={!aErr.contact}>Enter a phone number or email so we can reply</p>
          </div>
        </div>
        <div className="field">
          <label htmlFor="a-topic">What’s it about?</label>
          <select id="a-topic" value={a.topic} onChange={e => setA({ ...a, topic: e.target.value })}>
            {["Buying a car", "Finance", "Trade-in", "Something else"].map(t => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="a-msg">{sold ? "What are you after?" : "Question"}</label>
          <textarea id="a-msg" rows={3} maxLength={2000} aria-invalid={!!aErr.msg} aria-describedby="a-msg-err" value={a.msg}
            placeholder={sold ? "Something like this, under $20,000, automatic" : "Is it still available? Has the cambelt been done?"}
            onChange={e => { const n = { ...a, msg: e.target.value }; setA(n); recheck(aRules, aErr, setAErr, n, "msg"); }}
            onBlur={() => recheck(aRules, aErr, setAErr, a, "msg", true)} />
          <p className="err" id="a-msg-err" hidden={!aErr.msg}>{sold ? "Tell us what you’re looking for" : "Write your question"}</p>
        </div>
        <button className="btn" type="submit" disabled={aBusy}>{aBusy ? "Sending…" : sold ? "Send" : "Send question"}</button>
        <Notice result={aRes} />
      </form>
    </section>
  );
}
