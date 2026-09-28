import { revalidatePath } from "next/cache";
import { deletePhotos, updateCars } from "@/lib/store";
import { InputError, adminOnly, carFromInput, readJson } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };
const gone = () => new InputError("That car no longer exists. Refresh the page");

export const PUT = adminOnly(async (req: Request, { params }: Ctx) => {
  const { id } = await params;
  const body = await readJson(req, 50_000);
  let removed: string[] = [];
  const car = await updateCars(cars => {
    const i = cars.findIndex(c => c.id === id);
    if (i < 0) throw gone();
    const updated = carFromInput(body, cars[i]);
    removed = (cars[i].photos || []).filter(p => !updated.photos!.includes(p));
    cars[i] = updated;
    return updated;
  });
  await deletePhotos(removed);
  revalidatePath("/", "layout");
  return Response.json(car);
});

export const DELETE = adminOnly(async (_req: Request, { params }: Ctx) => {
  const { id } = await params;
  const car = await updateCars(cars => {
    const i = cars.findIndex(c => c.id === id);
    if (i < 0) throw gone();
    return cars.splice(i, 1)[0];
  });
  await deletePhotos(car.photos || []);
  revalidatePath("/", "layout");
  return Response.json({ ok: true });
});
