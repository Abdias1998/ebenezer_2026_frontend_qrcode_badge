"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, ScanLine, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/shared/LoadingState";
import { AdminShell } from "@/components/shared/AdminNav";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { attendanceService } from "@/services/attendance.service";
import { wordingFor } from "@/features/admin/scanEvents";
import {
  TicketResultCard,
  type TicketCheck,
} from "@/features/admin/components/TicketResultCard";

/**
 * Page ouverte en scannant un billet avec l'appareil photo du téléphone
 * (le QR contient un lien `/admin/verifier?t=<jeton chiffré>`). Elle affiche
 * l'état du billet sans rien enregistrer ; l'agent valide l'entrée d'un clic.
 */
export function VerifierClient() {
  const { user, isChecking, logout } = useAdminAuth();
  const token = useSearchParams().get("t") ?? "";

  const [check, setCheck] = useState<TicketCheck | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (isChecking || !user) return;
    if (!token) {
      setCheck({ kind: "error", message: "Lien de billet incomplet." });
      return;
    }
    let cancelled = false;
    attendanceService
      .verify(token)
      .then((data) => !cancelled && setCheck({ kind: "result", data }))
      .catch(
        (error: any) =>
          !cancelled &&
          setCheck({
            kind: "error",
            message: error?.message || "QR code non reconnu.",
          }),
      );
    return () => {
      cancelled = true;
    };
  }, [isChecking, user, token]);

  const eventId = check?.kind === "result" ? check.data.event.id : undefined;
  const wording = wordingFor(eventId);

  const confirm = async () => {
    if (check?.kind !== "result") return;
    setConfirming(true);
    try {
      const data = await attendanceService.checkIn(
        check.data.registration.id,
        check.data.event.id,
      );
      setCheck({ kind: "result", data });
      navigator.vibrate?.(data.alreadyCheckedIn ? [80, 60, 80] : 120);
    } catch (error: any) {
      setCheck({ kind: "error", message: error?.message || "Validation impossible." });
    } finally {
      setConfirming(false);
    }
  };

  return (
    <AdminShell
      section="/admin/scanner"
      title="Contrôle d'un billet"
      subtitle={check?.kind === "result" ? check.data.event.name : undefined}
      icon={<ShieldCheck />}
      user={user}
      isChecking={isChecking}
      onLogout={logout}
      narrow
    >
      <div className="space-y-4">
        {check ? (
          <TicketResultCard
            check={check}
            action={
              <Button
                variant="royal"
                size="lg"
                className="w-full"
                loading={confirming}
                onClick={confirm}
              >
                <CheckCircle2 className="h-5 w-5" />
                {wording.action}
              </Button>
            }
          />
        ) : (
          <LoadingState message="Vérification du billet..." />
        )}

        <Button asChild variant="outline" className="w-full">
          <Link href={eventId ? `/admin/scanner?event=${eventId}` : "/admin/scanner"}>
            <ScanLine className="h-4 w-4" />
            Ouvrir le scanner pour enchaîner les contrôles
          </Link>
        </Button>
      </div>
    </AdminShell>
  );
}
