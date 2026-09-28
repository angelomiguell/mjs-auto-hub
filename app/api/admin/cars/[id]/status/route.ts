import { revalidatePath } from "next/cache";
import { updateCars } from "@/lib/store";
import { InputError, adminOnly, readJson, setSoldDate } from "@/lib/api";

// Mark as sold / back in stock straight from the car list
export const PATCH = adminOnly(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const { status } = await readJson(req);
  if (status !== "sold" && status !== "available") throw new InputError("Choose sold or available");
  const car = await updateCars(cars => {
    const c = cars.find(x => x.id === id);
    if (!c) throw new InputError("That car no longer exists. Refresh the page");
    const before = { ...c };
    c.status = status;
    setSoldDate(c, before);
    return c;
  });
  revalidatePath("/", "layout");
  return Response.json(car);
});
