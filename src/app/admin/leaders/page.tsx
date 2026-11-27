import type { Metadata } from "next";
import { AdminLeadersClient } from "./AdminLeadersClient";

export const metadata: Metadata = {
  title: "Conférence des Leaders — Admin EBENEZER",
  robots: { index: false, follow: false },
};

export default function AdminLeadersPage() {
  return <AdminLeadersClient />;
}
