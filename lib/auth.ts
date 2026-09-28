import crypto from "crypto";

// Basic auth: any username, password from ADMIN_PASSWORD. Compared as hashes so timing reveals nothing.
export function isAdmin(authorization: string | null) {
  const password = process.env.ADMIN_PASSWORD || "";
  if (!password) return false;
  const [scheme, encoded] = (authorization || "").split(" ");
  const given = scheme === "Basic" && encoded ? Buffer.from(encoded, "base64").toString().split(":").slice(1).join(":") : "";
  const a = crypto.createHash("sha256").update(given).digest();
  const b = crypto.createHash("sha256").update(password).digest();
  return crypto.timingSafeEqual(a, b);
}
