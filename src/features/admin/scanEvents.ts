import { CAMP_EVENT_ID, CAMP_EVENT_NAME } from "@/features/camp/constants";
import {
  SEMINAIRE_EVENT_ID,
  SEMINAIRE_EVENT_NAME,
} from "@/features/seminaire/constants";
import {
  CONFERENCE_EVENT_ID,
  CONFERENCE_EVENT_NAME,
} from "@/features/conference/constants";
import { JDJ_CONFIG, JDJ_EVENT_NAME } from "@/features/jeunes/constants";
import { WORSHIP_CONFIG } from "@/features/worship/constants";
import {
  LEADERS_EVENT_ID,
  LEADERS_EVENT_NAME,
} from "@/features/leaders/constants";

/** Vocabulaire affiché au contrôle des billets (embarquement bus, entrée...). */
export interface CheckInWording {
  /** « Embarqué » / « Entré » — statut d'un billet scanné. */
  done: string;
  /** « Pas encore embarqué » — statut d'un billet non scanné. */
  pending: string;
  /** Titre de l'écran vert après un scan réussi. */
  success: string;
  /** Bouton qui enregistre l'entrée. */
  action: string;
  /** Titre court de la page du scanner. */
  scannerTitle: string;
}

const BUS_WORDING: CheckInWording = {
  done: "Embarqué",
  pending: "Pas encore embarqué",
  success: "Embarquement validé",
  action: "Valider l'embarquement",
  scannerTitle: "Contrôle d'embarquement",
};

const ENTRY_WORDING: CheckInWording = {
  done: "Présent",
  pending: "Pas encore arrivé",
  success: "Entrée validée",
  action: "Valider l'entrée",
  scannerTitle: "Contrôle des entrées",
};

export interface ScanEventOption {
  id: string;
  name: string;
  wording: CheckInWording;
}

export const SCAN_EVENTS: ScanEventOption[] = [
  { id: LEADERS_EVENT_ID, name: LEADERS_EVENT_NAME, wording: ENTRY_WORDING },
  { id: WORSHIP_CONFIG.eventId, name: WORSHIP_CONFIG.eventName, wording: BUS_WORDING },
  { id: JDJ_CONFIG.eventId, name: JDJ_EVENT_NAME, wording: BUS_WORDING },
  { id: CAMP_EVENT_ID, name: CAMP_EVENT_NAME, wording: ENTRY_WORDING },
  { id: SEMINAIRE_EVENT_ID, name: SEMINAIRE_EVENT_NAME, wording: ENTRY_WORDING },
  { id: CONFERENCE_EVENT_ID, name: CONFERENCE_EVENT_NAME, wording: ENTRY_WORDING },
].filter((option) => option.id);

export function wordingFor(eventId?: string): CheckInWording {
  return SCAN_EVENTS.find((e) => e.id === eventId)?.wording ?? ENTRY_WORDING;
}

export function formatClock(value?: string): string {
  if (!value) return "";
  return new Date(value).toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDayClock(value?: string): string {
  if (!value) return "";
  return new Date(value).toLocaleString("fr-FR", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
