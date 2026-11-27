"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { ArrowRight, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FormField } from "@/components/shared/FormField";
import { useSavedTicket } from "@/hooks/useSavedTicket";
import {
  leadersRegistrationSchema,
  type LeadersSchemaType,
} from "@/lib/validations/free-registration.schema";
import { LEADER_TITLES } from "@/features/leaders/constants";
import { LeadersBadgeCard } from "@/features/leaders/components/LeadersBadgeCard";
import { registrationService } from "@/services/registration.service";
import { COUNTRIES, scrollToFirstError } from "@/lib/utils";

interface Props {
  eventId: string;
}

export function LeadersForm({ eventId }: Props) {
  const { ticket, save, clear } = useSavedTicket(eventId);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<LeadersSchemaType>({
    resolver: zodResolver(leadersRegistrationSchema),
    mode: "onTouched",
    defaultValues: { country: "Bénin" },
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const onSubmit = handleSubmit(
    async (data) => {
      setSubmitError(null);
      try {
        const registration = await registrationService.submitFree(
          { ...data, whatsapp: data.phone },
          eventId,
        );
        save(registration);
        reset();
      } catch (error: any) {
        setSubmitError(error?.message || "Une erreur est survenue");
      }
    },
    () => scrollToFirstError(form.formState.errors),
  );

  if (ticket) {
    return <LeadersBadgeCard result={ticket} onNewRegistration={clear} />;
  }

  return (
    <motion.form
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      onSubmit={onSubmit}
      noValidate
      className="mx-auto max-w-xl rounded-[2rem] bg-white p-7 shadow-[0_30px_70px_-34px_rgba(10,22,64,0.55)] ring-1 ring-navy-100 sm:p-9"
    >
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-navy-950">Inscription</h2>
        <p className="mt-1 text-sm text-gray-500">
          Entrée libre et gratuite, inscription obligatoire. Votre badge avec
          QR code s&apos;affiche dès la validation du formulaire.
        </p>
      </div>

      {submitError && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3">
          <XCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-red-700">{submitError}</p>
        </div>
      )}

      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField id="cdl-lastName" label="Nom" required error={errors.lastName?.message}>
            <Input
              id="cdl-lastName"
              {...register("lastName")}
              placeholder="Ex : Dupont"
              error={!!errors.lastName}
              autoComplete="family-name"
            />
          </FormField>
          <FormField
            id="cdl-firstName"
            label="Prénom(s)"
            required
            error={errors.firstName?.message}
          >
            <Input
              id="cdl-firstName"
              {...register("firstName")}
              placeholder="Ex : Jean-Marc"
              error={!!errors.firstName}
              autoComplete="given-name"
            />
          </FormField>
        </div>

        <FormField
          id="cdl-phone"
          label="Numéro de contact (WhatsApp de préférence)"
          required
          error={errors.phone?.message}
        >
          <Input
            id="cdl-phone"
            type="tel"
            inputMode="tel"
            {...register("phone")}
            placeholder="+229 01 97 00 00 00"
            error={!!errors.phone}
            autoComplete="tel"
          />
        </FormField>

        <FormField
          id="cdl-title"
          label="Titre"
          required
          error={errors.title?.message}
        >
          <Select
            value={watch("title")}
            onValueChange={(v) =>
              setValue("title", v as LeadersSchemaType["title"], {
                shouldValidate: true,
              })
            }
          >
            <SelectTrigger id="cdl-title" error={!!errors.title}>
              <SelectValue placeholder="Sélectionnez votre titre" />
            </SelectTrigger>
            <SelectContent>
              {LEADER_TITLES.map((title) => (
                <SelectItem key={title} value={title}>
                  {title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField id="cdl-country" label="Pays de provenance" required error={errors.country?.message}>
            <Select
              value={watch("country")}
              onValueChange={(v) => setValue("country", v, { shouldValidate: true })}
            >
              <SelectTrigger id="cdl-country" error={!!errors.country}>
                <SelectValue placeholder="Sélectionnez votre pays" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {COUNTRIES.map((country) => (
                  <SelectItem key={country} value={country}>
                    {country}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField id="cdl-city" label="Ville de provenance" required error={errors.city?.message}>
            <Input
              id="cdl-city"
              {...register("city")}
              placeholder="Ex : Cotonou"
              error={!!errors.city}
              autoComplete="address-level2"
            />
          </FormField>
        </div>
      </div>

      <Button
        type="submit"
        variant="navy"
        size="lg"
        loading={isSubmitting}
        className="mt-7 w-full gap-2 rounded-full"
      >
        Je m&apos;inscris et je reçois mon badge
        <ArrowRight className="w-4 h-4" />
      </Button>
    </motion.form>
  );
}
