"use client";
import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import { ArrowSquareOut, CaretLeft, CaretRight, X } from "@phosphor-icons/react/ssr";
import { api } from "./api";
import { BODY_TYPES, isSold, rightcarUrl, type Car } from "@/lib/cars";

const SAFETY = [1, 2, 3, 4, 5];
const SIX = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6];

const FIELDS = ["year", "make", "model", "trim", "body", "origin", "price", "km", "owners", "note", "tag", "engine", "trans", "drive", "econ", "colorName", "color", "plate", "safetyStars", "economyStars", "co2Stars", "ratingSystem", "energyUse", "fuelCost", "co2Grams"] as const;
type Field = (typeof FIELDS)[number];
type Values = Record<Field, string>;
const REQUIRED: Partial<Record<Field, string>> = { year: "Enter the year, like 2017", make: "Enter the make, like Toyota", model: "Enter the model, like Corolla", price: "Enter the price", km: "Enter the kms" };

function initial(car: Car | null): Values {
  const v = Object.fromEntries(FIELDS.map(f => [f, car?.[f] != null ? String(car[f]) : ""])) as Values;
  if (!v.color) v.color = "#b8bcc2";
  if (!car) { v.body = "Sedan"; v.origin = "NZ New"; }
  if (v.body === "Truck") v.body = "Ute";
  return v;
}

// Shrink to max 1600px on the long side and save as JPEG, so uploads are quick on mobile data.
async function shrink(file: File): Promise<Blob> {
  let img: ImageBitmap | HTMLImageElement;
  try { img = await createImageBitmap(file, { imageOrientation: "from-image" }); }
  catch {
    img = await new Promise<HTMLImageElement>((ok, fail) => {
      const el = new Image();
      el.onload = () => ok(el);
      el.onerror = () => fail(new Error("unreadable"));
      el.src = URL.createObjectURL(file);
    });
  }
  const w = "naturalWidth" in img ? img.naturalWidth : img.width, h = "naturalHeight" in img ? img.naturalHeight : img.height;
  const scale = Math.min(1, 1600 / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, fail) => canvas.toBlob(b => (b ? ok(b) : fail(new Error("unreadable"))), "image/jpeg", 0.85));
}

type Props = { car: Car | null; onClose: () => void; onSaved: (car: Car, isNew: boolean) => void; onDeleted: (car: Car) => void };

export default function CarEditor({ car, onClose, onSaved, onDeleted }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const errorsRef = useRef<HTMLDivElement>(null);
  const [v, setV] = useState<Values>(() => initial(car));
  const [photos, setPhotos] = useState<string[]>(car?.photos || []);
  const [show, setShow] = useState(car ? !car.hidden : true);
  const [status, setStatus] = useState(isSold(car) ? "sold" : "available");
  const [featured, setFeatured] = useState(!!car?.featured);
  const [invalid, setInvalid] = useState<Partial<Record<Field, boolean>>>({});
  const [problems, setProblems] = useState<[Field, string][]>([]);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState(0);
  const [photoNote, setPhotoNote] = useState("");
  const [over, setOver] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const dirty = useRef(false);
  const touch = () => { dirty.current = true; };

  useEffect(() => {
    dialog.current?.showModal();
    document.getElementById(car ? "f-price" : "f-year")?.focus();
  }, [car]);
  useEffect(() => { if (problems.length || saveError) errorsRef.current?.focus(); }, [problems, saveError]);

  const close = (force = false) => {
    if (!force && dirty.current && !confirm("Discard your changes to this car?")) return;
    dialog.current?.close();
    onClose();
  };
  const set = (f: Field, value: string) => {
    setV(x => ({ ...x, [f]: value }));
    touch();
    if (invalid[f]) setInvalid(x => ({ ...x, [f]: false }));
  };
  // Price and kms: accept "16,990" or "$16 990", keep digits only
  const digitsOnBlur = (f: Field) => setV(x => ({ ...x, [f]: x[f].replace(/[^\d]/g, "") }));

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const bad = (Object.entries(REQUIRED) as [Field, string][]).filter(([f]) => {
      const val = v[f].trim();
      return !val || (["year", "price", "km"].includes(f) && !/^\d+$/.test(val.replace(/[,$\s]/g, "")));
    });
    setInvalid(Object.fromEntries(bad.map(([f]) => [f, true])));
    setProblems(bad);
    setSaveError("");
    if (bad.length) return;
    setSaving(true);
    try {
      const body = { ...Object.fromEntries(FIELDS.map(f => [f, v[f].trim()])), photos, hidden: !show, status, featured };
      const saved = await api<Car>(car ? `/api/admin/cars/${encodeURIComponent(car.id)}` : "/api/admin/cars", {
        method: car ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      dialog.current?.close();
      onSaved(saved, !car);
    } catch (err) { setSaveError((err as Error).message); }
    finally { setSaving(false); }
  };

  const remove = async () => {
    if (!car) return;
    setDeleting(true);
    try {
      await api(`/api/admin/cars/${encodeURIComponent(car.id)}`, { method: "DELETE" });
      dialog.current?.close();
      onDeleted(car);
    } catch (err) { setSaveError((err as Error).message); setConfirmDelete(false); }
    finally { setDeleting(false); }
  };

  const movePhoto = (i: number, dir: number) => {
    setPhotos(p => { const n = [...p]; [n[i], n[i + dir]] = [n[i + dir], n[i]]; return n; });
    touch();
  };
  const removePhoto = (i: number) => {
    setPhotos(p => p.filter((_, j) => j !== i));
    setPhotoNote("Photo removed. Press Save car to keep this change.");
    touch();
  };
  const addPhotos = async (list: FileList | null) => {
    const files = [...(list || [])].filter(f => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name));
    if (!files.length) return;
    let done = 0;
    const failed: string[] = [];
    setPending(files.length);
    for (const file of files) {
      setPhotoNote(`Uploading ${done + failed.length + 1} of ${files.length}…`);
      try {
        const blob = await shrink(file);
        const { path } = await api<{ path: string }>("/api/admin/photos", { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: blob });
        setPhotos(p => [...p, path]);
        done++;
        touch();
      } catch { failed.push(file.name); }
      setPending(files.length - done - failed.length);
    }
    setPhotoNote(
      (done ? `${done} photo${done > 1 ? "s" : ""} added. Press Save car to publish ${done > 1 ? "them" : "it"}.` : "") +
      (failed.length ? ` Couldn’t read ${failed.join(", ")}. Save ${failed.length > 1 ? "them" : "it"} as JPEG and try again.` : ""),
    );
  };
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); addPhotos(e.dataTransfer.files); };

  const input = (f: Field, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="field">
      <label htmlFor={`f-${f}`}>{label}</label>
      <input id={`f-${f}`} value={v[f]} aria-invalid={invalid[f] || undefined} onChange={e => set(f, e.target.value)} {...extra} />
    </div>
  );

  const starSelect = (f: Field, label: string, opts: number[], max: number) => (
    <div className="field">
      <label htmlFor={`f-${f}`}>{label}</label>
      <select id={`f-${f}`} value={v[f]} onChange={e => set(f, e.target.value)}>
        <option value="">Not rated</option>
        {opts.map(n => <option key={n} value={n}>{n} of {max} stars</option>)}
      </select>
    </div>
  );

  return (
    <dialog id="editor" ref={dialog} aria-labelledby="edTitle" onCancel={e => { e.preventDefault(); close(); }}>
      <form id="carForm" noValidate onSubmit={save}>
        <header className="ed-head">
          <div>
            <p className="ed-stock">{car ? `Stock #${car.id}` : "New listing"}</p>
            <h2 id="edTitle">{car ? `${car.year} ${car.make} ${car.model}` : "Add a car"}</h2>
          </div>
          <button type="button" className="icon-btn" aria-label="Close" onClick={() => close()}><X weight="bold" aria-hidden /></button>
        </header>

        <div className="ed-body">
          <div ref={errorsRef} tabIndex={-1}>
            {problems.length > 0 && (
              <div className="notice bad" role="alert">
                <strong>Fill these in before saving:</strong>
                <ul>{problems.map(([f, m]) => <li key={f}><a href={`#f-${f}`} onClick={e => { e.preventDefault(); document.getElementById(`f-${f}`)?.focus(); }}>{m}</a></li>)}</ul>
              </div>
            )}
            {saveError && <div className="notice bad" role="alert"><strong>Not saved.</strong> {saveError}.</div>}
          </div>

          <fieldset>
            <legend>Photos</legend>
            <p className="hint">The first photo is the one shown on the car’s card. Drag photos in, or use the button. Large photos are shrunk automatically.</p>
            {(photos.length > 0 || pending > 0) && (
              <div className="photos">
                {photos.map((p, i) => (
                  <div key={p} className="photo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p} alt={`Photo ${i + 1}`} />
                    {i === 0 && <span className="cover">Main photo</span>}
                    <div className="tools">
                      <span>
                        <button type="button" aria-label={`Move photo ${i + 1} earlier`} disabled={i === 0} onClick={() => movePhoto(i, -1)}><CaretLeft weight="bold" aria-hidden /></button>
                        <button type="button" aria-label={`Move photo ${i + 1} later`} disabled={i === photos.length - 1} onClick={() => movePhoto(i, 1)}><CaretRight weight="bold" aria-hidden /></button>
                      </span>
                      <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => removePhoto(i)}><X weight="bold" aria-hidden /></button>
                    </div>
                  </div>
                ))}
                {Array.from({ length: pending }, (_, i) => <div key={"up" + i} className="photo uploading">Uploading…</div>)}
              </div>
            )}
            <label className={"drop" + (over ? " over" : "")} onDragEnter={e => { e.preventDefault(); setOver(true); }} onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple onChange={e => { addPhotos(e.target.files); e.target.value = ""; }} />
              <strong>Add photos</strong>
              <span>or drag them here</span>
            </label>
            <p className="hint" aria-live="polite">{photoNote}</p>
          </fieldset>

          <fieldset>
            <legend>The car</legend>
            <div className="grid-3">
              {input("year", "Year", { inputMode: "numeric", placeholder: "2017", required: true, onBlur: () => digitsOnBlur("year") })}
              {input("make", "Make", { placeholder: "Toyota", list: "makes", required: true })}
              {input("model", "Model", { placeholder: "Corolla", required: true })}
              {input("trim", "Trim or variant", { placeholder: "GX" })}
              <div className="field">
                <label htmlFor="f-body">Body style</label>
                <select id="f-body" value={v.body} onChange={e => set("body", e.target.value)}>
                  {BODY_TYPES.map(b => <option key={b.value} value={b.value}>{b.label}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="f-origin">NZ New or import</label>
                <select id="f-origin" value={v.origin} onChange={e => set("origin", e.target.value)}><option>NZ New</option><option>Import</option></select>
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>Price and kms</legend>
            <div className="grid-3">
              <div className="field">
                <label htmlFor="f-price">Price (NZD)</label>
                <div className="prefix"><span>$</span><input id="f-price" inputMode="numeric" required placeholder="16990" value={v.price} aria-invalid={invalid.price || undefined} onChange={e => set("price", e.target.value)} onBlur={() => digitsOnBlur("price")} /></div>
              </div>
              <div className="field">
                <label htmlFor="f-km">Kms</label>
                <div className="prefix suffix"><input id="f-km" inputMode="numeric" required placeholder="84200" value={v.km} aria-invalid={invalid.km || undefined} onChange={e => set("km", e.target.value)} onBlur={() => digitsOnBlur("km")} /><span>km</span></div>
              </div>
              {input("owners", "Previous owners", { inputMode: "numeric", placeholder: "1", onBlur: () => digitsOnBlur("owners") })}
            </div>
          </fieldset>

          <fieldset>
            <legend>Description</legend>
            <div className="field">
              <label htmlFor="f-note">What buyers should know</label>
              <textarea id="f-note" rows={4} maxLength={1500} placeholder="Service history, recent work, extras, condition" value={v.note} onChange={e => set("note", e.target.value)} />
              <p className="hint"><span className="num">{v.note.length}</span> / 1500</p>
            </div>
            <div className="grid-2">
              {input("tag", "Badge on the card", { maxLength: 20, list: "tags", placeholder: "Just in" })}
              <div className="field">
                <label htmlFor="f-status">Status</label>
                <select id="f-status" value={status} onChange={e => { setStatus(e.target.value); touch(); }}><option value="available">In stock</option><option value="sold">Sold</option></select>
                <p className="hint">Sold cars stay on the website marked Sold and can’t be booked.</p>
              </div>
              <div className="field check">
                <label><input type="checkbox" checked={show} onChange={e => { setShow(e.target.checked); touch(); }} /> Show on the website</label>
                <p className="hint">Untick to take a car off the website completely without deleting it. To show it as sold, use Status instead.</p>
              </div>
              <div className="field check">
                <label><input type="checkbox" checked={featured} onChange={e => { setFeatured(e.target.checked); touch(); }} /> Highlight on the home page</label>
                <p className="hint">Up to 6 highlighted cars show on the home page. If none are ticked, the newest arrivals show instead.</p>
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>Plate and Rightcar ratings</legend>
            <p className="hint">The plate shows on the car’s page with a link to its Rightcar report. Look the car up on Rightcar, then copy its ratings and figures here. Leave anything Rightcar doesn’t show blank or on “Not rated”. The “last checked” date updates by itself when you change these.</p>
            <div className="grid-3">
              <div className="field">
                <label htmlFor="f-plate">Number plate <span className="opt">optional</span></label>
                <input id="f-plate" maxLength={6} autoCapitalize="characters" placeholder="ABC123" value={v.plate} aria-invalid={invalid.plate || undefined}
                  onChange={e => set("plate", e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} />
              </div>
              <div className="field rc-link">
                {v.plate
                  ? <a className="btn ghost" href={rightcarUrl(v.plate)} target="_blank" rel="noopener">Look up on Rightcar <ArrowSquareOut weight="bold" aria-hidden /></a>
                  : <p className="hint">Enter the plate to look it up on Rightcar.</p>}
              </div>
              {input("ratingSystem", "Safety rating system", { placeholder: "2025 VSRR", maxLength: 40 })}
              {starSelect("economyStars", "Energy economy", SIX, 6)}
              {input("energyUse", "Energy use", { placeholder: "8.4 L/100km", maxLength: 20 })}
              <div className="field">
                <label htmlFor="f-fuelCost">Annual fuel cost</label>
                <div className="prefix"><span>$</span><input id="f-fuelCost" inputMode="numeric" placeholder="3290" value={v.fuelCost} aria-invalid={invalid.fuelCost || undefined} onChange={e => set("fuelCost", e.target.value)} onBlur={() => digitsOnBlur("fuelCost")} /></div>
              </div>
              {starSelect("co2Stars", "Carbon emissions", SIX, 6)}
              <div className="field">
                <label htmlFor="f-co2Grams">CO2 per km</label>
                <div className="prefix suffix"><input id="f-co2Grams" inputMode="numeric" placeholder="195" value={v.co2Grams} onChange={e => set("co2Grams", e.target.value)} onBlur={() => digitsOnBlur("co2Grams")} /><span>g/km</span></div>
              </div>
              {starSelect("safetyStars", "Safety rating", SAFETY, 5)}
            </div>
          </fieldset>

          <fieldset>
            <legend>Specs</legend>
            <div className="grid-3">
              {input("engine", "Engine", { placeholder: "1.8L petrol" })}
              {input("trans", "Transmission", { placeholder: "CVT", list: "transList" })}
              {input("drive", "Drivetrain", { placeholder: "FWD", list: "driveList" })}
              {input("econ", "Fuel economy", { placeholder: "6.1 L/100km" })}
              {input("colorName", "Colour", { placeholder: "Silver Metallic" })}
              <div className="field">
                <label htmlFor="f-color">Drawing colour <span className="opt">if no photos</span></label>
                <input id="f-color" type="color" value={v.color} onChange={e => set("color", e.target.value)} />
              </div>
            </div>
          </fieldset>
        </div>

        <footer className="ed-foot">
          {car && (
            <div className="del-zone">
              {confirmDelete ? (
                <>
                  <p>Delete this car and its photos for good?</p>
                  <button type="button" className="btn danger" disabled={deleting} onClick={remove}>{deleting ? "Deleting…" : "Yes, delete"}</button>
                  <button type="button" className="btn ghost" autoFocus onClick={() => setConfirmDelete(false)}>Keep it</button>
                </>
              ) : <button type="button" className="btn danger-ghost" onClick={() => setConfirmDelete(true)}>Delete car</button>}
            </div>
          )}
          <div className="ed-actions">
            <button type="button" className="btn ghost" onClick={() => close()}>Cancel</button>
            <button type="submit" className="btn" disabled={saving || pending > 0}>{saving ? "Saving…" : "Save car"}</button>
          </div>
        </footer>
      </form>

      <datalist id="makes">{["Toyota", "Mazda", "Honda", "Nissan", "Subaru", "Mitsubishi", "Suzuki", "Ford", "Hyundai", "Kia", "Volkswagen"].map(m => <option key={m} value={m} />)}</datalist>
      <datalist id="tags">{["Just in", "NZ New", "Hybrid", "Electric", "Low kms", "Under $10k"].map(m => <option key={m} value={m} />)}</datalist>
      <datalist id="transList">{["Automatic", "CVT", "Manual", "6-speed Auto", "6-speed Manual"].map(m => <option key={m} value={m} />)}</datalist>
      <datalist id="driveList">{["FWD", "RWD", "AWD", "4WD"].map(m => <option key={m} value={m} />)}</datalist>
    </dialog>
  );
}
