import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifierClient } from "./VerifierClient";

export const metadata: Metadata = {
  title: "Contrôle d'un billet — Admin EBENEZER",
  robots: { index: false, follow: false },
};

export default function VerifierPage() {
  return (
    <Suspense>
      <VerifierClient />
    </Suspense>
  );
}
