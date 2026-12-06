export type Gender = "male" | "female";

export interface RegistrationFormData {
  // Personal
  firstName: string;
  lastName: string;
  gender: Gender;
  phone: string;
  whatsapp: string;
  email: string;
  photo?: File | null;

  // Terms
  acceptTerms: boolean;
}

export interface JeunesRegistrationData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  church?: string;
  tshirtSize?: string;
  pickupLocation: string;
  paymentNetwork: string;
  paymentPhone: string;
}

export type PayinNetwork = "mtn" | "moov" | "celtiis_bj";

export interface InitiatePaymentPayload {
  network: PayinNetwork;
  phoneNumber: string;
  amount: number;
  firstName: string;
  lastName: string;
  callbackInfo?: Record<string, unknown>;
}

export interface InitiatedPayment {
  reference: string;
  network: PayinNetwork;
  amount: number;
  status?: FeexPayStatus;
  reason?: string;
}

export type FeexPayStatus = "PENDING" | "SUCCESSFUL" | "FAILED";

export interface PaymentStatus {
  reference: string;
  status: FeexPayStatus;
  amount?: number;
  phoneNumber?: string;
  reason?: string;
}

/** Inscription gratuite (séminaire, camp) : aucun champ de paiement. */
export interface FreeRegistrationPayload {
  firstName: string;
  lastName: string;
  gender?: Gender;
  phone: string;
  whatsapp?: string;
  email?: string;
  city?: string;
  country?: string;
  church?: string;
  title?: string;
  profession?: string;
  company?: string;
  dob?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  address?: string;
  guardianName?: string;
  guardianRelation?: string;
  guardianPhone?: string;
  acceptRules?: boolean;
  parentalConsent?: boolean;
  dataConsent?: boolean;
}

export interface RegistrationResponse {
  id: string;
  registrationNumber: string;
  participant: {
    id: string;
    firstName: string;
    lastName: string;
    gender?: string;
    dob?: string;
    email: string;
    phone: string;
    city?: string;
    country?: string;
    church?: string;
    title?: string;
    profession?: string;
    company?: string;
    emergencyContactName?: string;
    emergencyContactPhone?: string;
    address?: string;
    guardianName?: string;
    guardianRelation?: string;
    guardianPhone?: string;
    tshirtSize?: string;
    pickupLocation?: string;
    photo?: string;
  };
  event: {
    id: string;
    name: string;
    startDate: string;
    endDate: string;
    location: string;
  };
  qrCode: string;
  badgePdf?: string;
  status: "confirmed" | "pending" | "cancelled" | "checked-in";
  createdAt: string;
}

export interface EventInfo {
  id: string;
  name: string;
  theme: string;
  description: string;
  startDate: string;
  endDate: string;
  location: string;
  logo?: string;
  image?: string;
  totalSlots: number;
  registeredCount: number;
  remainingSlots: number;
  status: "active" | "closed" | "upcoming" | "completed";
}

export interface RattrapagePayload {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  city?: string;
  country?: string;
  church?: string;
  tshirtSize?: string;
  pickupLocation?: string;
  eventId: string;
  paymentRef: string;
  paymentNetwork?: string;
  paymentPhone?: string;
  paymentAmount?: number;
}

export interface AdminRegistration {
  _id: string;
  id: string;
  registrationNumber: string;
  status: "pending" | "confirmed" | "checked-in" | "cancelled";
  paymentRef?: string;
  paymentNetwork?: string;
  paymentPhone?: string;
  paymentAmount?: number;
  checkedInAt?: string;
  /** SMS de remerciement envoyé depuis le tableau de bord. */
  thankedAt?: string;
  qrCode: string;
  participant?: {
    _id: string;
    firstName: string;
    lastName: string;
    gender?: string;
    dob?: string;
    email?: string;
    phone?: string;
    city?: string;
    country?: string;
    church?: string;
    title?: string;
    profession?: string;
    company?: string;
    emergencyContactName?: string;
    emergencyContactPhone?: string;
    address?: string;
    guardianName?: string;
    guardianRelation?: string;
    guardianPhone?: string;
    tshirtSize?: string;
    pickupLocation?: string;
    rulesAcceptedAt?: string;
    parentalConsentAt?: string;
    dataConsentAt?: string;
  };
  event?: {
    _id: string;
    name?: string;
    registrationPrefix?: string;
  };
  /** Dates (AAAA-MM-JJ) des séances où l'inscrit a été pointé. */
  attendanceDates?: string[];
  createdAt: string;
}

export interface PaginatedAdminRegistrations {
  items: AdminRegistration[];
  meta: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

export interface RegistrationStats {
  total: number;
  byTshirtSize: { value: string; count: number }[];
  byPickupLocation: { value: string; count: number }[];
  byCity: { value: string; count: number }[];
  byChurch: { value: string; count: number }[];
  byPaymentNetwork: { value: string; count: number }[];
  byStatus: { value: string; count: number }[];
  byCountry: { value: string; count: number }[];
  byGender: { value: string; count: number }[];
  byTitle: { value: string; count: number }[];
  byProfession: { value: string; count: number }[];
  /** Nombre de présents par séance (date AAAA-MM-JJ). */
  bySession?: { value: string; count: number }[];
  /** Somme des montants payés (FCFA). */
  totalAmount?: number;
}

export interface RegistrationListParams {
  eventId?: string;
  paid?: boolean;
  page?: number;
  limit?: number;
  tshirtSize?: string;
  pickupLocation?: string;
  city?: string;
  church?: string;
  country?: string;
  gender?: string;
  title?: string;
  profession?: string;
  paymentNetwork?: string;
  status?: string;
  /** Séance (AAAA-MM-JJ) : inscrits pointés ce jour-là. */
  presentOn?: string;
  /** Séance (AAAA-MM-JJ) : inscrits non pointés ce jour-là. */
  absentOn?: string;
  /** SMS de remerciement déjà envoyé (true) ou pas encore (false). */
  thanked?: boolean;
  search?: string;
}

/**
 * Résultat d'un contrôle de billet :
 * - `checked-in` : billet valide, entrée enregistrée à l'instant ;
 * - `already-checked-in` : billet déjà scanné (heure + agent du 1er scan) ;
 * - `valid` : billet valide, jamais scanné (vérification sans pointage).
 */
export type CheckInOutcome = "checked-in" | "already-checked-in" | "valid";

export interface CheckInResult {
  outcome: CheckInOutcome;
  alreadyCheckedIn: boolean;
  checkedInAt?: string;
  checkedInBy?: string;
  registration: {
    id: string;
    registrationNumber: string;
    status: string;
    paymentAmount?: number;
    paymentNetwork?: string;
    createdAt?: string;
  };
  participant: {
    firstName?: string;
    lastName?: string;
    gender?: string;
    email?: string;
    phone?: string;
    city?: string;
    country?: string;
    church?: string;
    title?: string;
    profession?: string;
    company?: string;
    pickupLocation?: string;
    tshirtSize?: string;
  };
  event: { id: string; name?: string; singleCheckIn?: boolean };
}

export interface ApiError {
  success: false;
  statusCode: number;
  message: string;
  errors?: string[];
}

