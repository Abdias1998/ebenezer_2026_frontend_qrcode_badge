"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Lock, MessageSquareText, Undo2, Unlock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { eventService } from "@/services/event.service";
import type { AdminRegistration } from "@/types/registration.types";

/* ------------------------------------------------------------------ */
/* Ouverture / fermeture des inscriptions                              */
/* ------------------------------------------------------------------ */

export function useRegistrationState(eventId: string) {
  return useQuery({
    queryKey: ["event-registration-state", eventId],
    queryFn: () => eventService.getRegistrationState(eventId),
    enabled: eventId.length > 0,
    staleTime: 30_000,
  });
}

/** Bouton admin : ouvre ou ferme les inscriptions sur le site public. */
export function RegistrationToggle({ eventId }: { eventId: string }) {
  const queryClient = useQueryClient();
  const { data } = useRegistrationState(eventId);
  const isOpen = data?.registrationOpen ?? true;

  const mutation = useMutation({
    mutationFn: (open: boolean) => eventService.setRegistrationOpen(eventId, open),
    onSuccess: (_, open) => {
      toast.success(
        open
          ? "Inscriptions rouvertes sur le site."
          : "Inscriptions fermées : le formulaire n'est plus accessible.",
      );
      queryClient.invalidateQueries({ queryKey: ["event-registration-state", eventId] });
    },
    onError: (error: any) =>
      toast.error(error?.message || "Impossible de modifier les inscriptions."),
  });

  if (!data) return null;

  const toggle = () => {
    const next = !isOpen;
    if (
      !next &&
      !window.confirm(
        "Fermer les inscriptions ? Le formulaire du site sera remplacé par un message « Inscriptions closes ».",
      )
    ) {
      return;
    }
    mutation.mutate(next);
  };

  return (
    <Button
      variant="outline"
      size="sm"
      className={`gap-1.5 ${isOpen ? "text-green-700" : "text-red-700"}`}
      loading={mutation.isPending}
      onClick={toggle}
      title={isOpen ? "Cliquer pour fermer" : "Cliquer pour rouvrir"}
    >
      {isOpen ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
      {isOpen ? "Inscriptions ouvertes" : "Inscriptions closes"}
    </Button>
  );
}

/* ------------------------------------------------------------------ */
/* SMS de remerciement                                                  */
/* ------------------------------------------------------------------ */

/** Caractères de l'alphabet SMS standard (GSM 03.38) : 160 car. par SMS. */
const GSM7 = new Set(
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?" +
    "¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà",
);

export function smsInfo(text: string): { parts: number; unicode: boolean } {
  const unicode = [...text].some((ch) => !GSM7.has(ch));
  const [single, multi] = unicode ? [70, 67] : [160, 153];
  const length = [...text].length;
  return {
    unicode,
    parts: length <= single ? 1 : Math.ceil(length / multi),
  };
}

/** Numéro au format international (+229 01XXXXXXXX pour le Bénin). */
export function toInternationalPhone(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  let digits = trimmed.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  // Numéro étranger saisi avec son indicatif : on le garde tel quel.
  if (trimmed.startsWith("+") && !digits.startsWith("229")) {
    return digits.length >= 8 ? `+${digits}` : null;
  }
  if (digits.startsWith("229")) digits = digits.slice(3);
  if (digits.length === 8) digits = `01${digits}`;
  return digits.length === 10 ? `+229${digits}` : null;
}

function firstNameOf(registration: AdminRegistration): string {
  const first = (registration.participant?.firstName ?? "").trim().split(/\s+/)[0] ?? "";
  return first ? first.charAt(0).toUpperCase() + first.slice(1).toLowerCase() : "";
}

export function buildThankYouText(template: string, registration: AdminRegistration): string {
  return template
    .replace(/\{prenom\}/gi, firstNameOf(registration))
    .replace(/\{nom\}/gi, (registration.participant?.lastName ?? "").trim())
    .replace(/ {2,}/g, " ")
    .replace(/\s+,/g, ",")
    .trim();
}

/**
 * Lien qui ouvre l'application Messages du téléphone avec le numéro et le
 * texte pré-remplis. « ?&body= » fonctionne à la fois sur Android et iPhone.
 */
export function smsHref(phone: string, text: string): string {
  return `sms:${phone}?&body=${encodeURIComponent(text)}`;
}

/** Modèle du message, mémorisé sur cet appareil. */
export function useThankYouTemplate(eventId: string, defaultMessage: string) {
  const storageKey = `thank-you-sms:${eventId}`;
  const [template, setTemplate] = useState(defaultMessage);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) setTemplate(saved);
    } catch {
      /* stockage indisponible : on garde le message par défaut */
    }
  }, [storageKey]);

  const update = (value: string) => {
    setTemplate(value);
    try {
      window.localStorage.setItem(storageKey, value);
    } catch {
      /* ignoré */
    }
  };

  return [template, update] as const;
}

export type ThankedFilter = "" | "todo" | "done";

export function ThankYouSmsPanel({
  template,
  onTemplateChange,
  defaultMessage,
  thankedCount,
  total,
  filter,
  onFilterChange,
}: {
  template: string;
  onTemplateChange: (value: string) => void;
  defaultMessage: string;
  thankedCount: number;
  total: number;
  filter: ThankedFilter;
  onFilterChange: (value: ThankedFilter) => void;
}) {
  const preview = template
    .replace(/\{prenom\}/gi, "Jean")
    .replace(/\{nom\}/gi, "Dupont");
  const { parts, unicode } = smsInfo(preview);
  const remaining = Math.max(total - thankedCount, 0);

  const chip = (value: ThankedFilter, label: string) => (
    <button
      type="button"
      onClick={() => onFilterChange(filter === value ? "" : value)}
      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
        filter === value
          ? "border-royal-500 bg-royal-50 text-royal-700"
          : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="form-section space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold text-gray-900">
          <MessageSquareText className="w-4 h-4 text-royal-600" />
          SMS de remerciement
        </h2>
        <span className="text-sm text-gray-600">
          <strong className="text-gray-900 tabular-nums">{thankedCount}</strong> / {total}{" "}
          remercié(s)
        </span>
      </div>

      {total > 0 && (
        <div className="h-2 rounded-full bg-gray-200 overflow-hidden">
          <div
            className="h-full bg-royal-500 transition-all"
            style={{ width: `${Math.round((thankedCount / total) * 100)}%` }}
          />
        </div>
      )}

      <Textarea
        value={template}
        onChange={(e) => onTemplateChange(e.target.value)}
        className="min-h-[96px]"
        aria-label="Message de remerciement"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
        <span>
          <code className="font-mono">{"{prenom}"}</code> est remplacé par le prénom de
          chaque invité.
        </span>
        <span className={parts > 1 ? "font-medium text-amber-700" : ""}>
          {[...preview].length} caractères · {parts} SMS
          {parts > 1 && unicode && " (retirez ê, ç, î, ô, emojis… pour tenir en 1 SMS)"}
        </span>
      </div>
      {template !== defaultMessage && (
        <button
          type="button"
          onClick={() => onTemplateChange(defaultMessage)}
          className="text-xs text-gray-500 underline hover:text-gray-700"
        >
          Revenir au message par défaut
        </button>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {chip("todo", `À remercier (${remaining})`)}
        {chip("done", `Déjà remerciés (${thankedCount})`)}
      </div>

      <p className="text-xs text-gray-500">
        Ouvrez cette page <strong>sur votre téléphone</strong> : le bouton « Envoyer le
        SMS » ouvre l&apos;application Messages avec le texte prêt, il ne reste qu&apos;à
        appuyer sur Envoyer. L&apos;envoi passe par votre forfait, sans frais
        supplémentaires.
      </p>
    </div>
  );
}

/** Bouton d'une ligne : ouvre l'appli SMS puis marque l'invité comme remercié. */
export function ThankYouSmsButton({
  registration,
  template,
  onMark,
  pending,
}: {
  registration: AdminRegistration;
  template: string;
  onMark: (thanked: boolean) => void;
  pending: boolean;
}) {
  const phone = toInternationalPhone(registration.participant?.phone);

  if (registration.thankedAt) {
    return (
      <span className="inline-flex items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
          <Check className="w-3.5 h-3.5" />
          Remercié le{" "}
          {new Date(registration.thankedAt).toLocaleDateString("fr-FR", {
            day: "2-digit",
            month: "short",
          })}
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 gap-1 text-xs text-gray-500"
          disabled={pending}
          onClick={() => onMark(false)}
        >
          <Undo2 className="w-3.5 h-3.5" />
          Annuler
        </Button>
      </span>
    );
  }

  if (!phone) {
    return <span className="text-xs text-amber-700">Numéro invalide, SMS impossible</span>;
  }

  return (
    <Button
      asChild
      variant="royal"
      size="sm"
      className="h-7 gap-1.5 text-xs"
    >
      <a
        href={smsHref(phone, buildThankYouText(template, registration))}
        onClick={() => onMark(true)}
        aria-disabled={pending}
      >
        <MessageSquareText className="w-3.5 h-3.5" />
        Envoyer le SMS
      </a>
    </Button>
  );
}
