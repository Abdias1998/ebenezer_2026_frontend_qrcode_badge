"use client";

import Image from "next/image";
import { CalendarDays, Crown, Download, Lock, MapPin, Mic, Send } from "lucide-react";
import { useRegistrationState } from "@/features/admin/components/ThankYouSms";
import { LeadersForm } from "@/features/leaders/components/LeadersForm";
import {
  LEADERS_CITY,
  LEADERS_CONTACT,
  LEADERS_DATE_LABEL,
  LEADERS_EVENT_ID,
  LEADERS_EVENT_NAME,
  LEADERS_ORGANIZER,
  LEADERS_POSTER_URL,
  LEADERS_SPEAKER,
  LEADERS_THEME,
  LEADERS_TIME_LABEL,
  LEADERS_VENUE,
} from "@/features/leaders/constants";

const CHIPS = [
  {
    icon: <CalendarDays className="w-4 h-4 text-gold-300" />,
    label: `${LEADERS_DATE_LABEL} · ${LEADERS_TIME_LABEL}`,
  },
  {
    icon: <MapPin className="w-4 h-4 text-gold-300" />,
    label: `${LEADERS_VENUE}, ${LEADERS_CITY}`,
  },
  {
    icon: <Mic className="w-4 h-4 text-gold-300" />,
    label: `Orateur : ${LEADERS_SPEAKER}`,
  },
];

export function LeadersPageClient() {
  const eventId = LEADERS_EVENT_ID || "default";
  const { data: registrationState } = useRegistrationState(LEADERS_EVENT_ID);
  const isClosed = registrationState?.registrationOpen === false;

  return (
    <main className="min-h-screen bg-royal-50/50">
      <section className="relative overflow-hidden hero-gradient text-white">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_top_left,_rgba(245,158,11,0.35),_transparent_60%)]" />
        <div className="relative max-w-3xl mx-auto px-4 py-14 sm:py-16 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-1.5 text-xs font-medium uppercase tracking-widest">
            <Crown className="w-3.5 h-3.5" />
            {LEADERS_ORGANIZER} présente
          </span>
          <h1 className="mt-5 text-4xl sm:text-5xl font-display font-bold tracking-tight text-balance">
            {LEADERS_EVENT_NAME}
          </h1>
          <p className="mt-4 text-xs uppercase tracking-[0.3em] text-gold-300">
            Thème
          </p>
          <p className="mt-1 max-w-xl mx-auto text-lg sm:text-xl font-semibold text-balance">
            {LEADERS_THEME}
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-3 text-xs sm:text-sm">
            {CHIPS.map((chip) => (
              <span
                key={chip.label}
                className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-2"
              >
                {chip.icon}
                {chip.label}
              </span>
            ))}
          </div>
          <p className="mt-5 text-sm font-bold uppercase tracking-wider text-gold-300">
            {isClosed
              ? "Inscriptions closes"
              : "Entrée libre et gratuite · Inscription obligatoire"}
          </p>
        </div>

        <div className="relative -mb-6 flex justify-center" aria-hidden>
          <div className="h-6 sm:h-8 w-full max-w-3xl bg-royal-50/50 rounded-t-[2rem] mx-4" />
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-4 pb-16 pt-16 sm:pt-20">
        {isClosed ? (
          <div className="mx-auto max-w-xl rounded-2xl bg-white p-8 text-center ring-1 ring-gray-100 shadow-card">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-royal-50">
              <Lock className="w-5 h-5 text-royal-600" />
            </span>
            <h2 className="mt-4 text-xl font-display font-bold text-gray-900">
              Les inscriptions sont closes
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              Merci à tous les leaders qui ont répondu présents à la{" "}
              {LEADERS_EVENT_NAME}. Que Dieu vous bénisse !
            </p>
          </div>
        ) : (
          <LeadersForm eventId={eventId} />
        )}

        <div className="mt-10 mx-auto max-w-xl flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-gray-100 shadow-card">
          <Image
            src={LEADERS_POSTER_URL}
            alt={`Affiche de la ${LEADERS_EVENT_NAME}`}
            width={86}
            height={108}
            className="rounded-lg shrink-0"
          />
          <div className="text-left">
            <p className="text-sm font-semibold text-gray-900">Partagez l&apos;affiche</p>
            <p className="text-xs text-gray-500">
              Invitez les leaders de votre église et de votre entourage.
            </p>
            <a
              href={LEADERS_POSTER_URL}
              download="affiche-conference-des-leaders.png"
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-navy-700 hover:underline"
            >
              <Download className="w-3.5 h-3.5" />
              Télécharger l&apos;affiche
            </a>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center gap-3 text-center">
          <p className="text-xs text-gray-500 max-w-sm">
            Des questions ? Appelez ou écrivez-nous au{" "}
            <strong>{LEADERS_CONTACT.label}</strong>.
          </p>
          <a
            href={LEADERS_CONTACT.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-gold text-white px-5 py-2.5 text-sm font-semibold shadow-soft hover:opacity-90 transition-opacity"
          >
            <Send className="w-4 h-4" />
            Nous écrire sur WhatsApp
          </a>
        </div>
      </section>

      <footer className="bg-gray-900 text-gray-400 py-8 text-center text-sm">
        <p className="font-medium text-white mb-1">
          {LEADERS_EVENT_NAME} · {LEADERS_ORGANIZER}
        </p>
        <p>Plateforme d&apos;inscription officielle</p>
      </footer>
    </main>
  );
}
