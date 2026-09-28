// Opening hours worked out in Auckland time, whatever the visitor's own time zone.
export function aucklandNow() {
  const parts = new Intl.DateTimeFormat("en-NZ", { timeZone: "Pacific/Auckland", weekday: "long", hour: "numeric", minute: "numeric", hour12: false }).formatToParts(new Date());
  const get = (t: string) => parts.find(p => p.type === t)?.value ?? "0";
  return { day: get("weekday"), mins: (+get("hour") % 24) * 60 + +get("minute") };
}

// "9.00am to 5.00pm" -> [540, 1020]; anything else (e.g. "Closed") -> null
export function parseHours(text: string): [number, number] | null {
  const m = [...String(text).matchAll(/(\d{1,2})(?:[.:](\d{2}))?\s*(am|pm)/gi)];
  if (m.length < 2) return null;
  const toMins = (x: RegExpMatchArray) => ((+x[1] % 12) + (x[3].toLowerCase() === "pm" ? 12 : 0)) * 60 + (+x[2] || 0);
  return [toMins(m[0]), toMins(m[1])];
}

const times = (text: string) => String(text).match(/\d{1,2}(?:[.:]\d{2})?\s*(?:am|pm)/gi) || [];

// "Open now until 5.00pm", "Closed now, opens at 9.00am", or null when there are no hours for today
export function openStatus(hours: [string, string][]) {
  const now = aucklandNow();
  const today = hours.find(([d]) => d === now.day);
  if (!today) return null;
  const span = parseHours(today[1]);
  const [opens, closes] = times(today[1]);
  if (span && now.mins >= span[0] && now.mins < span[1]) return { open: true, text: `Open now until ${closes} today`, today: today[1] };
  if (span && now.mins < span[0]) return { open: false, text: `Closed now, opens at ${opens} today`, today: today[1] };
  return { open: false, text: "Closed now. Send a message and we’ll reply when we open", today: today[1] };
}
