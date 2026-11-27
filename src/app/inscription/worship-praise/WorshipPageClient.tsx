"use client";

import { CalendarDays, MapPin, Music, Send, Bus } from "lucide-react";
import { JeunesForm } from "@/features/jeunes/components/JeunesForm";
import {
  WORSHIP_CONFIG,
  WORSHIP_EVENT_NAME,
  WORSHIP_GUESTS,
} from "@/features/worship/constants";

export function WorshipPageClient() {
  const eventId = WORSHIP_CONFIG.eventId || "default";

  return (
    <main className="min-h-screen bg-royal-50/50">
      {/* Hero */}
      <section className="relative overflow-hidden hero-gradient text-white">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_top_left,_rgba(245,158,11,0.35),_transparent_60%)]" />
        <div className="relative max-w-3xl mx-auto px-4 py-14 sm:py-16 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-1.5 text-xs font-medium uppercase tracking-widest">
            <Music className="w-3.5 h-3.5" />
            Revival Night · Édition Lomé
          </span>
          <h1 className="mt-5 text-4xl sm:text-5xl font-display font-bold tracking-tight text-balance">
            {WORSHIP_EVENT_NAME}
          </h1>
          <p className="mt-4 max-w-xl mx-auto text-sm sm:text-base text-royal-100/90 leading-relaxed">
            Une nuit d'adoration, de louange et de réveil, de 20h à l'aube.
            {WORSHIP_CONFIG.closed
              ? " Les inscriptions sont désormais fermées."
              : " Réserve ta place dès maintenant et choisis ton lieu de prise en charge."}
          </p>
          <p className="mt-3 max-w-xl mx-auto text-xs sm:text-sm text-royal-100/80">
            Avec {WORSHIP_GUESTS.join(", ")} et de nombreux chantres invités.
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-3 text-xs sm:text-sm">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-2">
              <CalendarDays className="w-4 h-4 text-gold-300" />
              Vendredi 27 novembre 2026 · 20h00 à l'aube
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-2">
              <MapPin className="w-4 h-4 text-gold-300" />
              Lycée d'Agoè Centre, Lomé
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-2">
              <Bus className="w-4 h-4 text-gold-300" />
              Prise en charge
            </span>
          </div>
        </div>

        <div className="relative -mb-6 flex justify-center" aria-hidden>
          <div className="h-6 sm:h-8 w-full max-w-3xl bg-royal-50/50 rounded-t-[2rem] mx-4" />
        </div>
      </section>

      {/* Form */}
      <section className="max-w-3xl mx-auto px-4 pb-16 pt-16 sm:pt-20">
        <JeunesForm
          eventId={eventId}
          eventName={WORSHIP_EVENT_NAME}
          config={WORSHIP_CONFIG}
        />

        <div className="mt-8 flex flex-col items-center gap-3 text-center">
          <p className="text-xs text-gray-500 max-w-sm">
            Des questions ? Écrivez-nous au{" "}
            <strong>+229 01 49 87 28 28</strong> sur WhatsApp.
          </p>
          <a
            href="https://wa.me/2290149872828"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-gold text-white px-5 py-2.5 text-sm font-semibold shadow-soft hover:opacity-90 transition-opacity"
          >
            <Send className="w-4 h-4" />
            Nous écrire sur WhatsApp
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-8 text-center text-sm">
        <p className="font-medium text-white mb-1">
          Worship &amp; Praise — Revival Night {new Date().getFullYear()}
        </p>
        <p>Plateforme d'inscription officielle</p>
        <div className="flex justify-center gap-4 mt-3 text-xs">
          <a href="/inscription/worship-praise" className="hover:text-white transition-colors">
            Worship &amp; Praise
          </a>
          <span>·</span>
          <a href="https://wa.me/2290149872828" className="hover:text-white transition-colors">
            Contact
          </a>
        </div>
      </footer>
    </main>
  );
}
