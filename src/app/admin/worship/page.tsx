import type { Metadata } from "next";
import { AdminJeunesClient } from "../jeunes/AdminJeunesClient";
import { WORSHIP_CONFIG } from "@/features/worship/constants";

export const metadata: Metadata = {
  title: "Payements Worship & Praise — Admin EBENEZER",
  robots: { index: false, follow: false },
};

export default function AdminWorshipPage() {
  return <AdminJeunesClient config={WORSHIP_CONFIG} section="/admin/worship" />;
}
