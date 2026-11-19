import { z } from "zod";
import {
  TSHIRT_SIZES,
  PICKUP_LOCATIONS,
  PAYMENT_NETWORKS,
} from "@/features/jeunes/constants";

const isValidPhone = (val: string) => {
  const digits = val.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15;
};

const isValidBeninMomoPhone = (val: string) => {
  let digits = val.replace(/\D/g, "");
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }
  if (digits.startsWith("229")) {
    digits = digits.slice(3);
  }
  if (digits.startsWith("01")) {
    return digits.length === 10 && /^01[1-9]\d{7}$/.test(digits);
  }
  return /^[1-9]\d{7}$/.test(digits);
};

const paymentNetworkOptions = PAYMENT_NETWORKS.map((n) => n.value) as [
  string,
  ...string[],
];

export const jeunesRegistrationSchema = z.object({
  firstName: z
    .string()
    .min(2, "Le prénom doit contenir au moins 2 caractères")
    .max(50, "Le prénom est trop long")
    .regex(/^[a-zA-ZÀ-ÿ\s'-]+$/, "Caractères invalides"),
  lastName: z
    .string()
    .min(2, "Le nom doit contenir au moins 2 caractères")
    .max(50, "Le nom est trop long")
    .regex(/^[a-zA-ZÀ-ÿ\s'-]+$/, "Caractères invalides"),
  email: z.string().email("Adresse email invalide"),
  phone: z
    .string()
    .min(8, "Numéro invalide")
    .refine(isValidPhone, "Format de téléphone invalide"),
  city: z.string().min(2, "Veuillez indiquer votre ville"),
  country: z.string().min(1, "Veuillez sélectionner votre pays"),
  church: z.string().optional(),
  tshirtSize: z.enum(TSHIRT_SIZES, {
    required_error: "Veuillez sélectionner votre taille de t-shirt",
  }),
  pickupLocation: z.enum(PICKUP_LOCATIONS, {
    required_error: "Veuillez sélectionner votre lieu de prise en charge",
  }),
  paymentNetwork: z.enum(paymentNetworkOptions, {
    required_error: "Veuillez choisir un réseau Mobile Money",
  }),
  paymentPhone: z
    .string()
    .min(1, "Veuillez indiquer votre numéro Mobile Money")
    .refine(isValidBeninMomoPhone, {
      message:
        "Numéro Mobile Money invalide (ex : 0167919100 ou 67919150)",
    }),
});

export type JeunesSchemaType = z.infer<typeof jeunesRegistrationSchema>;

/** Même formulaire, sans t-shirt (ex. Worship & Praise). */
export const jeunesNoTshirtSchema = jeunesRegistrationSchema.extend({
  tshirtSize: z.enum(TSHIRT_SIZES).optional(),
});

export type JeunesFormValues = z.infer<typeof jeunesNoTshirtSchema>;