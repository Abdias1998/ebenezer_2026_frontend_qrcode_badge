"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, FileDown, ImageDown, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/shared/LoadingState";
import { downloadFile } from "@/lib/utils";
import {
  badgeCanvasToPdf,
  renderLeadersBadge,
  type LeadersBadgeEvent,
} from "@/lib/badge/leadersBadge";
import {
  LEADERS_CITY,
  LEADERS_EVENT_NAME,
  LEADERS_ORGANIZER,
  LEADERS_SPEAKER,
  LEADERS_THEME,
  LEADERS_VENUE,
  LEADER_TITLE_OTHER,
} from "@/features/leaders/constants";
import type { RegistrationResponse } from "@/types/registration.types";

const BADGE_EVENT: LeadersBadgeEvent = {
  organizer: LEADERS_ORGANIZER,
  name: LEADERS_EVENT_NAME,
  theme: LEADERS_THEME,
  headerDate: "05 décembre 2026 · Cotonou",
  venue: LEADERS_VENUE,
  city: LEADERS_CITY,
  scheduleLine: "Samedi 5 décembre 2026 · 09h00",
  speaker: LEADERS_SPEAKER,
};

interface Props {
  result: RegistrationResponse;
  onNewRegistration?: () => void;
}

/** Badge affiché après l'inscription, téléchargeable en PDF ou en image. */
export function LeadersBadgeCard({ result, onNewRegistration }: Props) {
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const p = result.participant;
    renderLeadersBadge(
      {
        firstName: p.firstName,
        lastName: p.lastName,
        title: p.title === LEADER_TITLE_OTHER ? undefined : p.title,
        city: p.city,
        country: p.country,
        registrationNumber: result.registrationNumber,
        qrCode: result.qrCode,
      },
      BADGE_EVENT,
    )
      .then((c) => {
        if (cancelled) return;
        setCanvas(c);
        setPreview(c.toDataURL("image/png"));
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [result]);

  const fileBase = `badge-${result.registrationNumber}`;

  const downloadPdf = () => {
    if (!canvas) return;
    const url = URL.createObjectURL(badgeCanvasToPdf(canvas));
    downloadFile(url, `${fileBase}.pdf`);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const downloadPng = () => {
    if (preview) downloadFile(preview, `${fileBase}.png`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mx-auto max-w-xl"
    >
      <div className="form-section text-center">
        <div className="w-16 h-16 mx-auto rounded-full bg-green-100 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8 text-green-600" />
        </div>
        <h2 className="mt-4 text-2xl font-bold text-gray-900">
          Inscription confirmée !
        </h2>
        <p className="mt-2 text-sm text-gray-600">
          {result.participant.firstName} {result.participant.lastName}, voici
          votre badge pour la {LEADERS_EVENT_NAME}.
        </p>

        <div className="mt-6 mx-auto max-w-[300px]">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt={`Badge de ${result.participant.firstName} ${result.participant.lastName}`}
              className="w-full h-auto rounded-xl shadow-[0_20px_50px_-20px_rgba(10,22,64,0.6)]"
            />
          ) : failed ? (
            // Repli : au moins le QR code si le badge n'a pas pu être dessiné.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={result.qrCode} alt="QR code d'accès" className="w-full h-auto" />
          ) : (
            <LoadingState message="Préparation de votre badge..." />
          )}
        </div>

        <div className="mt-6 flex flex-col sm:flex-row justify-center gap-3">
          <Button
            type="button"
            variant="navy"
            className="gap-2 rounded-full"
            onClick={downloadPdf}
            disabled={!canvas}
          >
            <FileDown className="w-4 h-4" />
            Télécharger le badge (PDF)
          </Button>
          <Button
            type="button"
            variant="outline"
            className="gap-2 rounded-full"
            onClick={downloadPng}
            disabled={!preview}
          >
            <ImageDown className="w-4 h-4" />
            Enregistrer en image
          </Button>
        </div>

        <p className="mt-6 text-xs text-gray-500">
          Venez avec ce badge (imprimé ou sur votre téléphone) : son QR code
          sera scanné à l&apos;entrée de la salle.
        </p>

        {onNewRegistration && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mt-4 gap-2"
            onClick={onNewRegistration}
          >
            <UserPlus className="w-4 h-4" />
            Inscrire une autre personne
          </Button>
        )}
      </div>
    </motion.div>
  );
}
