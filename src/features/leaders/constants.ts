export const LEADERS_EVENT_ID = process.env.NEXT_PUBLIC_LEADERS_EVENT_ID || "";

export const LEADERS_EVENT_NAME = "Conférence des Leaders";
export const LEADERS_ORGANIZER = "Centre La Grâce Parle";
export const LEADERS_THEME = "L'onction pour impacter les nations";
export const LEADERS_SPEAKER = "Proph. Héritier Museba";

export const LEADERS_DATE_LABEL = "Samedi 5 décembre 2026";
export const LEADERS_TIME_LABEL = "09h00";
export const LEADERS_VENUE = "Salle Bleue du Palais des Congrès";
export const LEADERS_CITY = "Cotonou";

export const LEADERS_POSTER_URL = "/leaders/affiche.png";

export const LEADERS_CONTACT = {
  label: "+229 01 50 50 50 11",
  whatsappUrl: "https://wa.me/2290150505011",
};

/** Choix du champ « Titre ». */
export const LEADER_TITLES = [
  "Leader d'église",
  "Leader politique",
  "Leader chef d'entreprise",
  "Leader d'opinion",
  "Autres",
] as const;

/** Titre sans valeur sur le badge : non imprimé. */
export const LEADER_TITLE_OTHER = "Autres";
