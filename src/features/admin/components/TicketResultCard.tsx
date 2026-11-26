"use client";

import type { ReactNode } from "react";
import {
  AlertTriangle,
  Bus,
  CalendarDays,
  CheckCircle2,
  Church,
  MapPin,
  Phone,
  ShieldCheck,
  Ticket,
  Wallet,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { CheckInResult } from "@/types/registration.types";
import {
  formatClock,
  formatDayClock,
  wordingFor,
} from "@/features/admin/scanEvents";

export type TicketCheck =
  | { kind: "result"; data: CheckInResult }
  | { kind: "error"; message: string };

const NETWORK_LABELS: Record<string, string> = {
  mtn: "MTN",
  moov: "Moov",
  celtiis_bj: "Celtiis",
};

function Row({ icon, label, value }: { icon: ReactNode; label: string; value?: ReactNode }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-3 py-2.5">
      <span className="mt-0.5 text-gray-400 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>
      <span className="w-28 shrink-0 text-sm text-gray-500">{label}</span>
      <span className="min-w-0 flex-1 text-sm font-medium text-gray-900 break-words">
        {value}
      </span>
    </div>
  );
}

/**
 * Verdict d'un billet scanné : bandeau de couleur (valide / déjà scanné /
 * invalide) lisible d'un coup d'œil, puis le détail de l'inscrit.
 */
export function TicketResultCard({
  check,
  action,
  className,
}: {
  check: TicketCheck;
  /** Bouton affiché sous un billet valide pas encore scanné. */
  action?: ReactNode;
  className?: string;
}) {
  if (check.kind === "error") {
    return (
      <div
        className={cn(
          "overflow-hidden rounded-2xl border border-red-200 bg-white shadow-card",
          className,
        )}
      >
        <div className="flex items-center gap-4 bg-red-600 px-5 py-5 text-white">
          <XCircle className="h-12 w-12 shrink-0" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-red-100">
              Accès refusé
            </p>
            <p className="text-2xl font-bold leading-tight">Billet invalide</p>
          </div>
        </div>
        <p className="px-5 py-4 text-sm text-red-800">{check.message}</p>
      </div>
    );
  }

  const { data } = check;
  const wording = wordingFor(data.event.id);
  const fullName =
    `${data.participant.firstName ?? ""} ${data.participant.lastName ?? ""}`.trim() ||
    "Participant";
  const network = data.registration.paymentNetwork
    ? NETWORK_LABELS[data.registration.paymentNetwork] ??
      data.registration.paymentNetwork
    : undefined;
  const payment =
    data.registration.paymentAmount != null
      ? `${data.registration.paymentAmount.toLocaleString("fr-FR")} FCFA${
          network ? ` · ${network}` : ""
        }`
      : undefined;

  const banner = {
    "checked-in": {
      tone: "bg-green-600",
      sub: "text-green-100",
      icon: <CheckCircle2 className="h-12 w-12 shrink-0" />,
      eyebrow: "Billet valide",
      title: wording.success,
      detail: `à ${formatClock(data.checkedInAt)}`,
    },
    "already-checked-in": {
      tone: "bg-amber-500",
      sub: "text-amber-50",
      icon: <AlertTriangle className="h-12 w-12 shrink-0" />,
      eyebrow: "Attention — billet déjà utilisé",
      title: `Déjà ${wording.done.toLowerCase()}`,
      detail: [
        data.checkedInAt && `le ${formatDayClock(data.checkedInAt)}`,
        data.checkedInBy && `par ${data.checkedInBy}`,
      ]
        .filter(Boolean)
        .join(" "),
    },
    valid: {
      tone: "bg-navy-700",
      sub: "text-navy-100",
      icon: <ShieldCheck className="h-12 w-12 shrink-0" />,
      eyebrow: "Billet valide · payé",
      title: wording.pending,
      detail: "Ce billet n'a encore jamais été scanné.",
    },
  }[data.outcome];

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-card",
        className,
      )}
    >
      <div className={cn("flex items-center gap-4 px-5 py-5 text-white", banner.tone)}>
        {banner.icon}
        <div className="min-w-0">
          <p className={cn("text-xs font-semibold uppercase tracking-widest", banner.sub)}>
            {banner.eyebrow}
          </p>
          <p className="text-2xl font-bold leading-tight">{banner.title}</p>
          {banner.detail && (
            <p className={cn("mt-0.5 text-sm", banner.sub)}>{banner.detail}</p>
          )}
        </div>
      </div>

      <div className="px-5 pt-4">
        <p className="text-xl font-bold text-gray-900">{fullName}</p>
        <p className="mt-0.5 flex items-center gap-1.5 font-mono text-sm text-gray-500">
          <Ticket className="h-3.5 w-3.5" />
          {data.registration.registrationNumber}
        </p>
      </div>

      <div className="divide-y divide-gray-100 px-5 pb-2 pt-2">
        <Row icon={<Bus />} label="Prise en charge" value={data.participant.pickupLocation} />
        <Row icon={<Phone />} label="Téléphone" value={data.participant.phone} />
        <Row icon={<Wallet />} label="Paiement" value={payment} />
        <Row icon={<Church />} label="Église" value={data.participant.church} />
        <Row
          icon={<MapPin />}
          label="Ville"
          value={[data.participant.city, data.participant.country].filter(Boolean).join(", ")}
        />
        <Row icon={<CalendarDays />} label="Événement" value={data.event.name} />
      </div>

      {action && data.outcome === "valid" && (
        <div className="border-t border-gray-100 bg-gray-50 px-5 py-4">{action}</div>
      )}
    </div>
  );
}
