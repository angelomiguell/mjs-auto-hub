// Calls the admin API. Any error comes back as a plain message to show on screen.
export async function api<T = unknown>(url: string, opts: RequestInit = {}): Promise<T> {
  // location.origin never includes a user:password@ part, which fetch() refuses.
  const res = await fetch(location.origin + url, { cache: "no-store", ...opts });
  if (res.status === 401) throw new Error("Your sign-in expired. Reload the page and enter the password again");
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong");
  return data as T;
}
