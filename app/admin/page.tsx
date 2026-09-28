import AdminApp from "./AdminApp";

// Behind the password (see proxy.ts). Everything on this page loads from the admin API.
export const dynamic = "force-dynamic";

export default function AdminPage() {
  return <AdminApp />;
}
