import type { Metadata, Viewport } from "next";
import { LeadersPageClient } from "./LeadersPageClient";

const TITLE = "Conférence des Leaders — Inscription";
const DESCRIPTION =
  "Samedi 5 décembre 2026 à 09h00, Salle Bleue du Palais des Congrès de Cotonou, avec le Proph. Héritier Museba. Thème : L'onction pour impacter les nations. Entrée libre et gratuite, inscription obligatoire.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    locale: "fr_FR",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/leaders/affiche.png", width: 864, height: 1080 }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/leaders/affiche.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#6e1712",
};

export default function LeadersPage() {
  return <LeadersPageClient />;
}
