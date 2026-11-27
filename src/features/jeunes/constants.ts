export const TSHIRT_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"] as const;

export const PICKUP_LOCATIONS = [

  // Cotonou
  "Centre La Grâce Parle Jericho",
  "Stade Mathieu Kérékou",
  "CEG Godomey",
  "Carrefour Cococodji",
  "Porto Novo"
] as const;

export const JDJ_EVENT_NAME = "Jeûne des Jeunes";

export const JDJ_REGISTRATION_FEE = 7000;

/**
 * Événement payant bâti sur le modèle du Jeûne des Jeunes : formulaire,
 * paiement Mobile Money, reprise du paiement et tableau de bord admin.
 */
export interface PaidEventConfig {
  eventId: string;
  eventName: string;
  /** Frais d'inscription en FCFA. */
  fee: number;
  /** Clé localStorage du paiement en attente (une par événement). */
  pendingPaymentKey: string;
  /** Demande la taille de t-shirt (le t-shirt est inclus dans les frais). */
  withTshirt: boolean;
  /** Variable d'environnement contenant l'ID de l'événement. */
  envVarName: string;
  /** Nom du fichier PDF exporté depuis l'admin. */
  pdfFileName: string;
  /**
   * Inscriptions fermées : le formulaire (et donc le paiement) n'est plus
   * proposé. Un paiement déjà lancé peut toujours être finalisé.
   */
  closed?: boolean;
}

export const JDJ_CONFIG: PaidEventConfig = {
  eventId: process.env.NEXT_PUBLIC_JDJ_EVENT_ID || "",
  eventName: JDJ_EVENT_NAME,
  fee: JDJ_REGISTRATION_FEE,
  pendingPaymentKey: "jdj.pendingPayment",
  withTshirt: true,
  envVarName: "NEXT_PUBLIC_JDJ_EVENT_ID",
  pdfFileName: "inscrits-jeunes-des-jeunes.pdf",
};

export const PAYMENT_NETWORKS = [
  { value: "mtn", label: "MTN Mobile Money" },
  { value: "moov", label: "Moov Money" },
  { value: "celtiis_bj", label: "Celtiis Cash" },
] as const;