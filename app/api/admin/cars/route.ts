import { revalidatePath } from "next/cache";
import { getCars, updateCars } from "@/lib/store";
import { adminOnly, carFromInput, readJson } from "@/lib/api";

export const GET = adminOnly(async () => Response.json(await getCars()));

export const POST = adminOnly(async (req: Request) => {
  const body = await readJson(req, 50_000);
  const car = await updateCars(cars => {
    const nums = cars.map(c => +String(c.id).replace(/\D/g, "")).filter(Number.isFinite);
    const id = "MJ" + (Math.max(1000, ...nums) + 1);
    const newest = Math.min(0, ...cars.map(c => Number(c.added) || 0));
    const car = { ...carFromInput(body), id, added: newest - 1, listedAt: new Date().toISOString() };
    cars.unshift(car);
    return car;
  });
  revalidatePath("/", "layout");
  return Response.json(car, { status: 201 });
});
