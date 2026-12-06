"use client";

import { Crown, Globe2, MapPin, Phone } from "lucide-react";
import {
  EventRegistrationsDashboard,
  type ExportColumn,
} from "@/features/admin/components/EventRegistrationsDashboard";
import {
  LEADERS_EVENT_ID,
  LEADERS_THANK_YOU_SMS,
} from "@/features/leaders/constants";

const STATUS_LABELS: Record<string, string> = {
  "checked-in": "Présent",
  confirmed: "Inscrit",
  pending: "En attente",
  cancelled: "Annulé",
};

const arrivedAt = (value?: string) =>
  value ? new Date(value).toLocaleString("fr-FR") : "";

const EXPORT_COLUMNS: ExportColumn[] = [
  { header: "N° inscription", value: (r) => r.registrationNumber },
  { header: "Nom", value: (r) => r.participant?.lastName },
  { header: "Prénom", value: (r) => r.participant?.firstName },
  { header: "Titre", value: (r) => r.participant?.title },
  { header: "Téléphone", value: (r) => r.participant?.phone },
  { header: "Pays", value: (r) => r.participant?.country },
  { header: "Ville", value: (r) => r.participant?.city },
  { header: "Statut", value: (r) => STATUS_LABELS[r.status] ?? r.status },
  { header: "Arrivée", value: (r) => arrivedAt(r.checkedInAt) },
];

export function AdminLeadersClient() {
  return (
    <EventRegistrationsDashboard
      eventId={LEADERS_EVENT_ID}
      envVarName="NEXT_PUBLIC_LEADERS_EVENT_ID"
      section="/admin/leaders"
      title="Conférence des Leaders"
      icon={<Crown className="w-5 h-5 text-royal-600" />}
      audienceLabel="leaders"
      exportColumns={EXPORT_COLUMNS}
      exportFileName="conference-des-leaders"
      registrationControl
      thankYouSms={{ defaultMessage: LEADERS_THANK_YOU_SMS }}
      statFilters={[
        {
          title: "Titre",
          icon: <Crown className="w-3.5 h-3.5" />,
          statsKey: "byTitle",
          filterKey: "title",
        },
        {
          title: "Pays",
          icon: <Globe2 className="w-3.5 h-3.5" />,
          statsKey: "byCountry",
          filterKey: "country",
        },
        {
          title: "Ville",
          icon: <MapPin className="w-3.5 h-3.5" />,
          statsKey: "byCity",
          filterKey: "city",
        },
      ]}
      renderDetails={(registration) => {
        const p = registration.participant;
        const provenance = [p?.country, p?.city].filter(Boolean).join(" - ");
        return (
          <>
            {p?.title && (
              <span className="flex items-center gap-1">
                <Crown className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                <span className="font-medium text-gray-700">{p.title}</span>
              </span>
            )}
            {provenance && (
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                <span className="font-medium text-gray-700">{provenance}</span>
              </span>
            )}
            {p?.phone && (
              <span className="flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                <span className="font-medium text-gray-700">{p.phone}</span>
              </span>
            )}
          </>
        );
      }}
    />
  );
}
