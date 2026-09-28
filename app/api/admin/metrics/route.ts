import { getCars, getList, getViews, nzDay } from "@/lib/store";
import { adminOnly } from "@/lib/api";
import { carName, isSold, type Car } from "@/lib/cars";

type Entry = { receivedAt: string; carId?: string };

// Dashboard figures, all worked out from the real data each time they're asked for.
export const GET = adminOnly(async () => {
  const [cars, leads, messages, views7, viewsToday] = await Promise.all([
    getCars(), getList<Entry>("leads"), getList<Entry>("messages"), getViews(7), getViews(1),
  ]);
  const now = Date.now(), DAY = 86_400_000;
  const today = nzDay();
  const month = today.slice(0, 7); // e.g. 2026-09, New Zealand time
  const nzDayOf = (iso: string) => nzDay(new Date(iso));
  const days = (a: string | number, b: string | number) => Math.max(0, Math.round((+new Date(b) - +new Date(a)) / DAY));
  const avg = (list: number[]) => (list.length ? Math.round(list.reduce((s, n) => s + n, 0) / list.length) : null);
  const sum = (list: Car[]) => list.reduce((s, c) => s + (Number(c.price) || 0), 0);

  const listed = cars.filter(c => !c.hidden);
  const inStock = listed.filter(c => !isSold(c));
  const sold = cars.filter(c => isSold(c));
  const soldThisMonth = sold.filter(c => c.soldAt && nzDayOf(c.soldAt).slice(0, 7) === month);
  const count = (list: Entry[], fromMs: number) => list.filter(x => new Date(x.receivedAt).getTime() >= fromMs).length;
  const todayCount = (list: Entry[]) => list.filter(x => nzDayOf(x.receivedAt) === today).length;

  const enquiries: Record<string, number> = {};
  for (const x of [...leads, ...messages]) if (x.carId) enquiries[x.carId] = (enquiries[x.carId] || 0) + 1;
  const byId = Object.fromEntries(cars.map(c => [c.id, c]));
  const top = (obj: Record<string, number>) =>
    Object.entries(obj).filter(([id]) => byId[id]).sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([id, n]) => ({ id, name: carName(byId[id]) || id, sold: isSold(byId[id]), count: n }));

  return Response.json({
    generatedAt: new Date().toISOString(),
    stock: {
      inStock: inStock.length,
      value: sum(inStock),
      needsPhotos: inStock.filter(c => !(c.photos || []).length).length,
      hidden: cars.filter(c => c.hidden).length,
      avgDaysListed: avg(inStock.filter(c => c.listedAt).map(c => days(c.listedAt!, now))),
      withListDate: inStock.filter(c => c.listedAt).length,
    },
    sales: {
      total: sold.length,
      thisMonth: soldThisMonth.length,
      thisMonthValue: sum(soldThisMonth),
      last30: sold.filter(c => c.soldAt && now - +new Date(c.soldAt) <= 30 * DAY).length,
      avgDaysToSell: avg(sold.filter(c => c.listedAt && c.soldAt).map(c => days(c.listedAt!, c.soldAt!))),
      withDates: sold.filter(c => c.listedAt && c.soldAt).length,
    },
    leads: { today: todayCount(leads), last7: count(leads, now - 7 * DAY), total: leads.length },
    messages: { today: todayCount(messages), last7: count(messages, now - 7 * DAY), total: messages.length },
    views: {
      today: Object.values(viewsToday).reduce((s, n) => s + n, 0),
      last7: Object.values(views7).reduce((s, n) => s + n, 0),
      topCars: top(views7),
    },
    topEnquired: top(enquiries),
  });
});
