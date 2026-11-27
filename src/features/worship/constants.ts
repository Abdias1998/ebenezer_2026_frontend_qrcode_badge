import type { PaidEventConfig } from "@/features/jeunes/constants";

export const WORSHIP_EVENT_NAME = "Worship & Praise — Revival Night";

export const WORSHIP_REGISTRATION_FEE = 5000;

export const WORSHIP_CONFIG: PaidEventConfig = {
  eventId: process.env.NEXT_PUBLIC_WORSHIP_EVENT_ID || "",
  eventName: WORSHIP_EVENT_NAME,
  fee: WORSHIP_REGISTRATION_FEE,
  pendingPaymentKey: "worship.pendingPayment",
  withTshirt: false,
  envVarName: "NEXT_PUBLIC_WORSHIP_EVENT_ID",
  pdfFileName: "inscrits-worship-praise-lome.pdf",
  closed: true,
};

export const WORSHIP_GUESTS = [
  "Evg. Ese Beloved",
  "Dany Kasongo",
  "Proph. Asher Ruona",
  "Pastor Lawrence Oyor",
  "Pastor Godswill Oyor",
  "Chantres John & Gifty",
] as const;
