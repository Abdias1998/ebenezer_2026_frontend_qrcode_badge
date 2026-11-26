"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FileDown,
  Mail,
  Phone,
  QrCode,
  RefreshCw,
  ScanLine,
  Search,
  Ticket,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LoadingState } from "@/components/shared/LoadingState";
import { ErrorState } from "@/components/shared/ErrorState";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { AdminShell, type AdminSection } from "@/components/shared/AdminNav";
import { registrationService } from "@/services/registration.service";
import { attendanceService } from "@/services/attendance.service";
import { downloadFile, downloadImage, cn } from "@/lib/utils";
import {
  formatClock,
  formatDayClock,
  wordingFor,
  type CheckInWording,
} from "@/features/admin/scanEvents";
import type {
  AdminRegistration,
  RegistrationListParams,
} from "@/types/registration.types";
import {
  TSHIRT_SIZES,
  PICKUP_LOCATIONS,
  PAYMENT_NETWORKS,
  JDJ_CONFIG,
  type PaidEventConfig,
} from "@/features/jeunes/constants";

const NETWORK_LABELS: Record<string, string> = {
  mtn: "MTN",
  moov: "Moov",
  celtiis_bj: "Celtiis",
};

const PAGE_SIZE = 25;
const REFRESH_INTERVAL_MS = 20_000;

type PresenceFilter = "" | "checked-in" | "confirmed";

function formatAmount(amount?: number): string {
  if (amount == null) return "";
  return `${amount.toLocaleString("fr-FR")} FCFA`;
}

function fullNameOf(registration: AdminRegistration): string {
  return (
    `${registration.participant?.firstName ?? ""} ${
      registration.participant?.lastName ?? ""
    }`.trim() || "Participant"
  );
}

function StatusBadge({
  registration,
  wording,
}: {
  registration: AdminRegistration;
  wording: CheckInWording;
}) {
  switch (registration.status) {
    case "checked-in":
      return (
        <Badge variant="success" className="whitespace-nowrap">
          <CheckCircle2 className="h-3 w-3" />
          {wording.done}
          {registration.checkedInAt && ` · ${formatClock(registration.checkedInAt)}`}
        </Badge>
      );
    case "confirmed":
      return (
        <Badge variant="secondary" className="whitespace-nowrap text-gray-600">
          <Clock className="h-3 w-3" />
          {wording.pending}
        </Badge>
      );
    case "cancelled":
      return <Badge variant="destructive">Annulé</Badge>;
    default:
      return <Badge variant="warning">Paiement en attente</Badge>;
  }
}

function KpiCard({
  label,
  value,
  hint,
  icon,
  tone,
  children,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: ReactNode;
  tone: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-gray-500">{label}</p>
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg [&>svg]:h-4 [&>svg]:w-4",
            tone,
          )}
        >
          {icon}
        </span>
      </div>
      <p className="mt-1 text-2xl font-bold tabular-nums text-gray-900 sm:text-3xl">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      {children}
    </div>
  );
}

export function AdminJeunesClient({
  config = JDJ_CONFIG,
  section = "/admin/jeunes",
}: {
  /** Événement payant affiché ; Jeûne des Jeunes par défaut. */
  config?: PaidEventConfig;
  section?: AdminSection;
} = {}) {
  const EVENT_ID = config.eventId;
  const wording = wordingFor(EVENT_ID);
  const { user, isChecking, logout } = useAdminAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AdminRegistration | null>(null);
  const [showRattrapage, setShowRattrapage] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [filters, setFilters] = useState<RegistrationListParams>({});
  const [presence, setPresence] = useState<PresenceFilter>("");

  const hasEventId = EVENT_ID.length > 0;
  const enabled = !isChecking && !!user && hasEventId;

  const appliedFilters: RegistrationListParams = {
    eventId: EVENT_ID,
    paid: true,
    tshirtSize: filters.tshirtSize || undefined,
    pickupLocation: filters.pickupLocation || undefined,
    city: filters.city || undefined,
    church: filters.church || undefined,
    paymentNetwork: filters.paymentNetwork || undefined,
    status: presence || undefined,
    search: filters.search || undefined,
  };

  const { data, isLoading, isError, refetch, isFetching, dataUpdatedAt } = useQuery({
    queryKey: ["paid-registrations", page, appliedFilters],
    queryFn: () =>
      registrationService.list({ ...appliedFilters, page, limit: PAGE_SIZE }),
    enabled,
    refetchInterval: REFRESH_INTERVAL_MS,
  });

  const { data: stats, refetch: refetchStats } = useQuery({
    queryKey: ["paid-registrations-stats", EVENT_ID],
    queryFn: () => registrationService.stats({ eventId: EVENT_ID, paid: true }),
    enabled,
    refetchInterval: REFRESH_INTERVAL_MS,
  });

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ["paid-registrations"] });
    queryClient.invalidateQueries({ queryKey: ["paid-registrations-stats"] });
  };

  const checkInMutation = useMutation({
    mutationFn: (registrationId: string) =>
      attendanceService.checkIn(registrationId, EVENT_ID),
    onSuccess: (result) => {
      const name = `${result.participant.firstName ?? ""} ${
        result.participant.lastName ?? ""
      }`.trim();
      if (result.alreadyCheckedIn) {
        toast.warning(
          `${name} : déjà ${wording.done.toLowerCase()} (${formatDayClock(result.checkedInAt)}).`,
        );
      } else {
        toast.success(`${name} : ${wording.success.toLowerCase()}.`);
      }
      setSelected(null);
      refreshAll();
    },
    onError: (error: any) =>
      toast.error(error?.message || "Validation impossible."),
  });

  const total = stats?.total ?? 0;
  const checkedIn = stats?.byStatus.find((s) => s.value === "checked-in")?.count ?? 0;
  const remaining = Math.max(total - checkedIn, 0);
  const rate = total > 0 ? Math.round((checkedIn / total) * 100) : 0;

  const setFilter = (key: keyof RegistrationListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined }));
    setPage(1);
  };

  const toggleFilter = (key: keyof RegistrationListParams, value: string) => {
    setFilter(key, filters[key] === value ? "" : value);
  };

  const hasActiveFilters = !!presence || Object.values(filters).some((v) => !!v);

  const resetFilters = () => {
    setFilters({});
    setPresence("");
    setPage(1);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await registrationService.exportListToPdf({
        eventId: EVENT_ID,
        paid: true,
      });
      const url = URL.createObjectURL(blob);
      downloadFile(url, config.pdfFileName);
      URL.revokeObjectURL(url);
      toast.success("PDF généré avec succès.");
    } catch (error) {
      console.error(error);
      toast.error("Impossible de générer le PDF.");
    } finally {
      setExporting(false);
    }
  };

  const pickupOptions =
    stats?.byPickupLocation.length
      ? stats.byPickupLocation
      : PICKUP_LOCATIONS.map((value) => ({ value, count: 0 }));

  return (
    <AdminShell
      section={section}
      title={config.eventName}
      subtitle={
        dataUpdatedAt
          ? `Inscriptions payées · actualisé à ${formatClock(new Date(dataUpdatedAt).toISOString())}`
          : "Inscriptions payées"
      }
      icon={<Wallet />}
      user={user}
      isChecking={isChecking}
      onLogout={logout}
      actions={
        <>
          <Button asChild variant="royal" size="sm" className="gap-1.5" disabled={!hasEventId}>
            <Link href={`/admin/scanner?event=${EVENT_ID}`}>
              <ScanLine className="h-3.5 w-3.5" />
              Scanner les billets
            </Link>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={!hasEventId}
            onClick={() => setShowRattrapage(true)}
          >
            <UserPlus className="h-3.5 w-3.5" />
            Rattrapage
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={exporting || !hasEventId}
            onClick={handleExport}
          >
            <FileDown className="h-3.5 w-3.5" />
            {exporting ? "Génération..." : "PDF"}
          </Button>
        </>
      }
    >
      {!hasEventId ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center text-sm text-amber-800">
          Configuration requise : renseignez{" "}
          <code className="font-mono text-xs">{config.envVarName}</code>{" "}
          (identifiant de l&apos;événement).
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <KpiCard
              label="Inscrits payés"
              value={total.toLocaleString("fr-FR")}
              icon={<Users />}
              tone="bg-navy-50 text-navy-700"
            />
            <KpiCard
              label="Montant encaissé"
              value={
                <span className="text-xl sm:text-2xl">
                  {(stats?.totalAmount ?? 0).toLocaleString("fr-FR")}
                  <span className="ml-1 text-sm font-semibold text-gray-500">FCFA</span>
                </span>
              }
              hint={`${formatAmount(config.fee)} par personne`}
              icon={<Wallet />}
              tone="bg-gold-50 text-gold-700"
            />
            <KpiCard
              label={`${wording.done}s`}
              value={checkedIn.toLocaleString("fr-FR")}
              hint={`${rate} % des inscrits`}
              icon={<Bus />}
              tone="bg-green-50 text-green-700"
            >
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-green-500 transition-all"
                  style={{ width: `${rate}%` }}
                />
              </div>
            </KpiCard>
            <KpiCard
              label={wording.pending}
              value={remaining.toLocaleString("fr-FR")}
              hint="Billets jamais scannés"
              icon={<Clock />}
              tone="bg-gray-100 text-gray-600"
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
            <section className="min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white">
              <div className="space-y-3 border-b border-gray-200 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="grid w-full grid-cols-3 rounded-lg border border-gray-200 bg-gray-50 p-0.5 text-xs font-medium sm:inline-flex sm:w-auto sm:text-sm">
                    {(
                      [
                        ["", "Tous", total],
                        ["checked-in", `${wording.done}s`, checkedIn],
                        ["confirmed", wording.pending, remaining],
                      ] as const
                    ).map(([value, label, count]) => (
                      <button
                        key={value || "all"}
                        type="button"
                        onClick={() => {
                          setPresence(value);
                          setPage(1);
                        }}
                        className={cn(
                          "rounded-md px-2 py-1.5 leading-tight transition-colors sm:px-3",
                          presence === value
                            ? "bg-white text-gray-900 shadow-sm"
                            : "text-gray-500 hover:text-gray-800",
                        )}
                      >
                        {label}
                        <span className="ml-1.5 text-xs tabular-nums text-gray-400">
                          {count}
                        </span>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      refetch();
                      refetchStats();
                    }}
                    className="ml-auto inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                  >
                    <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
                    Actualiser
                  </button>
                </div>

                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <Input
                      className="h-10 pl-9"
                      placeholder="Nom, téléphone, e-mail, n° de billet"
                      value={filters.search ?? ""}
                      onChange={(e) => setFilter("search", e.target.value)}
                    />
                  </div>
                  <Select
                    value={filters.pickupLocation ?? ""}
                    onValueChange={(v) => setFilter("pickupLocation", v)}
                  >
                    <SelectTrigger className="h-10">
                      <SelectValue placeholder="Lieu de prise en charge" />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {pickupOptions.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.value}
                          {item.count > 0 && ` (${item.count})`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select
                    value={filters.paymentNetwork ?? ""}
                    onValueChange={(v) => setFilter("paymentNetwork", v)}
                  >
                    <SelectTrigger className="h-10">
                      <SelectValue placeholder="Réseau de paiement" />
                    </SelectTrigger>
                    <SelectContent>
                      {PAYMENT_NETWORKS.map((network) => (
                        <SelectItem key={network.value} value={network.value}>
                          {network.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {(config.withTshirt || hasActiveFilters) && (
                  <div className="flex flex-wrap items-center gap-2">
                    {config.withTshirt && (
                      <Select
                        value={filters.tshirtSize ?? ""}
                        onValueChange={(v) => setFilter("tshirtSize", v)}
                      >
                        <SelectTrigger className="h-9 w-44">
                          <SelectValue placeholder="Taille de t-shirt" />
                        </SelectTrigger>
                        <SelectContent>
                          {TSHIRT_SIZES.map((size) => (
                            <SelectItem key={size} value={size}>
                              {size}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    {hasActiveFilters && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1.5 text-gray-600"
                        onClick={resetFilters}
                      >
                        <X className="h-3.5 w-3.5" />
                        Effacer les filtres
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {isLoading && <LoadingState message="Chargement des inscriptions..." />}

              {isError && (
                <div className="p-4">
                  <ErrorState
                    type="network"
                    onRetry={() => refetch()}
                    message="Impossible de charger les inscriptions."
                  />
                </div>
              )}

              {data && data.items.length === 0 && (
                <div className="px-4 py-16 text-center text-sm text-gray-500">
                  {hasActiveFilters
                    ? "Aucune inscription ne correspond à ces filtres."
                    : "Aucun paiement enregistré pour le moment."}
                </div>
              )}

              {data && data.items.length > 0 && (
                <>
                  {/* Tableau (écrans larges) */}
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
                        <tr>
                          <th className="px-4 py-3">Participant</th>
                          <th className="px-4 py-3">Contact</th>
                          <th className="px-4 py-3">Prise en charge</th>
                          <th className="px-4 py-3">Paiement</th>
                          <th className="px-4 py-3">Statut</th>
                          <th className="px-4 py-3 text-right">
                            <span className="sr-only">Actions</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {data.items.map((registration) => (
                          <tr
                            key={registration._id}
                            className="cursor-pointer hover:bg-gray-50"
                            onClick={() => setSelected(registration)}
                          >
                            <td className="min-w-[200px] px-4 py-3">
                              <p className="font-medium text-gray-900">
                                {fullNameOf(registration)}
                              </p>
                              <p className="whitespace-nowrap font-mono text-xs text-gray-500">
                                {registration.registrationNumber}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-gray-600">
                              <p className="whitespace-nowrap">
                                {registration.participant?.phone}
                              </p>
                              <p className="max-w-[200px] truncate text-xs text-gray-400">
                                {registration.participant?.email}
                              </p>
                            </td>
                            <td className="max-w-[220px] px-4 py-3 text-gray-700">
                              <p className="truncate">
                                {registration.participant?.pickupLocation || "—"}
                              </p>
                              <p className="truncate text-xs text-gray-400">
                                {registration.participant?.city}
                              </p>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3">
                              <p className="font-medium tabular-nums text-gray-900">
                                {formatAmount(registration.paymentAmount) || "—"}
                              </p>
                              <p className="text-xs text-gray-400">
                                {registration.paymentNetwork
                                  ? NETWORK_LABELS[registration.paymentNetwork] ??
                                    registration.paymentNetwork
                                  : ""}
                                {registration.paymentNetwork && " · "}
                                {new Date(registration.createdAt).toLocaleDateString(
                                  "fr-FR",
                                  { day: "2-digit", month: "short" },
                                )}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge registration={registration} wording={wording} />
                            </td>
                            <td className="px-4 py-3 text-right">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="gap-1.5 text-gray-600"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelected(registration);
                                }}
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Détails
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Liste (mobile) */}
                  <ul className="divide-y divide-gray-100 md:hidden">
                    {data.items.map((registration) => (
                      <li key={registration._id}>
                        <button
                          type="button"
                          onClick={() => setSelected(registration)}
                          className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-gray-50"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-gray-900">
                              {fullNameOf(registration)}
                            </p>
                            <p className="font-mono text-xs text-gray-500">
                              {registration.registrationNumber}
                            </p>
                            {registration.participant?.pickupLocation && (
                              <p className="mt-1 flex items-center gap-1 truncate text-xs text-gray-500">
                                <Bus className="h-3 w-3 shrink-0" />
                                {registration.participant.pickupLocation}
                              </p>
                            )}
                          </div>
                          <StatusBadge registration={registration} wording={wording} />
                        </button>
                      </li>
                    ))}
                  </ul>

                  <div className="flex items-center justify-between gap-3 border-t border-gray-200 px-4 py-3 text-sm text-gray-500">
                    <span>
                      {(data.meta.page - 1) * data.meta.limit + 1}–
                      {Math.min(data.meta.page * data.meta.limit, data.meta.total)} sur{" "}
                      {data.meta.total}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => p - 1)}
                        aria-label="Page précédente"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <span className="px-2 tabular-nums">
                        {data.meta.page} / {data.meta.pages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page >= data.meta.pages}
                        onClick={() => setPage((p) => p + 1)}
                        aria-label="Page suivante"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </section>

            <aside className="space-y-4">
              <BreakdownCard
                title="Par lieu de prise en charge"
                icon={<Bus className="h-4 w-4" />}
                items={stats?.byPickupLocation ?? []}
                total={total}
                active={filters.pickupLocation ?? ""}
                onSelect={(v) => toggleFilter("pickupLocation", v)}
              />
              <BreakdownCard
                title="Par ville"
                items={stats?.byCity ?? []}
                total={total}
                active={filters.city ?? ""}
                onSelect={(v) => toggleFilter("city", v)}
                limit={6}
              />
              <BreakdownCard
                title="Par église"
                items={stats?.byChurch ?? []}
                total={total}
                active={filters.church ?? ""}
                onSelect={(v) => toggleFilter("church", v)}
                limit={6}
              />
            </aside>
          </div>
        </div>
      )}

      <DetailsDialog
        registration={selected}
        wording={wording}
        checkingIn={checkInMutation.isPending}
        onCheckIn={(id) => checkInMutation.mutate(id)}
        onClose={() => setSelected(null)}
      />

      <RattrapageDialog
        eventId={EVENT_ID}
        config={config}
        open={showRattrapage}
        onClose={() => setShowRattrapage(false)}
        onCreated={() => {
          setShowRattrapage(false);
          refreshAll();
        }}
      />
    </AdminShell>
  );
}

function BreakdownCard({
  title,
  icon,
  items,
  total,
  active,
  onSelect,
  limit = 12,
}: {
  title: string;
  icon?: ReactNode;
  items: { value: string; count: number }[];
  total: number;
  active: string;
  onSelect: (value: string) => void;
  limit?: number;
}) {
  if (items.length === 0) return null;
  const max = Math.max(...items.map((i) => i.count), 1);
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-900">
        {icon && <span className="text-gray-400">{icon}</span>}
        {title}
      </p>
      <ul className="space-y-1">
        {items.slice(0, limit).map((item) => (
          <li key={item.value}>
            <button
              type="button"
              onClick={() => onSelect(item.value)}
              title={`${item.count} sur ${total}`}
              className={cn(
                "w-full rounded-md px-2 py-1.5 text-left transition-colors",
                active === item.value ? "bg-royal-50 ring-1 ring-royal-200" : "hover:bg-gray-50",
              )}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate text-gray-700">{item.value}</span>
                <span className="font-semibold tabular-nums text-gray-900">{item.count}</span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-gray-100">
                <div
                  className={cn(
                    "h-full rounded-full",
                    active === item.value ? "bg-royal-500" : "bg-navy-400",
                  )}
                  style={{ width: `${(item.count / max) * 100}%` }}
                />
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value?: ReactNode }) {
  if (!value) return null;
  return (
    <div className="flex gap-3 py-2 text-sm">
      <dt className="w-36 shrink-0 text-gray-500">{label}</dt>
      <dd className="min-w-0 flex-1 break-words font-medium text-gray-900">{value}</dd>
    </div>
  );
}

function DetailsDialog({
  registration,
  wording,
  checkingIn,
  onCheckIn,
  onClose,
}: {
  registration: AdminRegistration | null;
  wording: CheckInWording;
  checkingIn: boolean;
  onCheckIn: (registrationId: string) => void;
  onClose: () => void;
}) {
  if (!registration) return null;

  const p = registration.participant;
  const network = registration.paymentNetwork
    ? NETWORK_LABELS[registration.paymentNetwork] ?? registration.paymentNetwork
    : undefined;

  const downloadQr = () => {
    if (!registration.qrCode) return;
    downloadImage(registration.qrCode, `${registration.registrationNumber}.png`);
    toast.success("QR code téléchargé.");
  };

  return (
    <Dialog open={!!registration} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {fullNameOf(registration)}
          </DialogTitle>
          <DialogDescription className="flex items-center gap-2">
            <Ticket className="h-3.5 w-3.5" />
            <span className="font-mono">{registration.registrationNumber}</span>
            <StatusBadge registration={registration} wording={wording} />
          </DialogDescription>
        </DialogHeader>

        {registration.status === "confirmed" && (
          <Button
            variant="royal"
            size="lg"
            className="w-full"
            loading={checkingIn}
            onClick={() => onCheckIn(registration.id || registration._id)}
          >
            <CheckCircle2 className="h-5 w-5" />
            {wording.action} (pointage manuel)
          </Button>
        )}
        {registration.status === "checked-in" && registration.checkedInAt && (
          <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
            {wording.done} le {formatDayClock(registration.checkedInAt)}.
          </p>
        )}

        <dl className="divide-y divide-gray-100">
          <DetailRow
            label="Téléphone"
            value={
              p?.phone && (
                <a href={`tel:${p.phone}`} className="inline-flex items-center gap-1.5 hover:underline">
                  <Phone className="h-3.5 w-3.5 text-gray-400" />
                  {p.phone}
                </a>
              )
            }
          />
          <DetailRow
            label="E-mail"
            value={
              p?.email && (
                <a href={`mailto:${p.email}`} className="inline-flex items-center gap-1.5 hover:underline">
                  <Mail className="h-3.5 w-3.5 text-gray-400" />
                  {p.email}
                </a>
              )
            }
          />
          <DetailRow label="Prise en charge" value={p?.pickupLocation} />
          <DetailRow
            label="Ville"
            value={[p?.city, p?.country].filter(Boolean).join(", ")}
          />
          <DetailRow label="Église" value={p?.church} />
          <DetailRow label="T-shirt" value={p?.tshirtSize} />
          <DetailRow
            label="Montant payé"
            value={formatAmount(registration.paymentAmount)}
          />
          <DetailRow
            label="Mobile Money"
            value={[network, registration.paymentPhone].filter(Boolean).join(" · ")}
          />
          <DetailRow
            label="Réf. paiement"
            value={
              registration.paymentRef && (
                <span className="font-mono text-xs">{registration.paymentRef}</span>
              )
            }
          />
          <DetailRow label="Payé le" value={formatDayClock(registration.createdAt)} />
        </dl>

        {registration.qrCode && (
          <div className="flex items-center gap-4 rounded-xl border border-gray-200 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={registration.qrCode}
              alt={`QR ${registration.registrationNumber}`}
              className="h-28 w-28 shrink-0"
            />
            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-sm font-medium text-gray-900">
                <QrCode className="h-4 w-4 text-gray-400" />
                Billet (QR code)
              </p>
              <p className="text-xs text-gray-500">
                À renvoyer au participant s&apos;il a perdu son billet.
              </p>
              <Button variant="outline" size="sm" className="gap-1.5" onClick={downloadQr}>
                <Download className="h-3.5 w-3.5" />
                Télécharger
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

const EMPTY_RATTRAPAGE_FORM = {
  paymentRef: "",
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  city: "",
  country: "Bénin",
  church: "",
  tshirtSize: "",
  pickupLocation: "",
  paymentNetwork: "",
  paymentPhone: "",
  paymentAmount: JDJ_CONFIG.fee,
};

type RattrapageStringField = Exclude<
  keyof typeof EMPTY_RATTRAPAGE_FORM,
  "paymentAmount"
>;

function RattrapageDialog({
  eventId,
  config,
  open,
  onClose,
  onCreated,
}: {
  eventId: string;
  config: PaidEventConfig;
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [form, setForm] = useState({
    ...EMPTY_RATTRAPAGE_FORM,
    paymentAmount: config.fee,
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) setForm({ ...EMPTY_RATTRAPAGE_FORM, paymentAmount: config.fee });
  }, [open, config.fee]);

  const set =
    (key: RattrapageStringField) =>
    (value: string) =>
      setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = async () => {
    const required: Array<[RattrapageStringField, string]> = [
      ["paymentRef", "la référence de paiement"],
      ["firstName", "le prénom"],
      ["lastName", "le nom"],
      ["phone", "le numéro de téléphone"],
      ["city", "la ville"],
    ];
    for (const [key, label] of required) {
      if (!form[key].trim()) {
        toast.error(`Veuillez renseigner ${label}.`);
        return;
      }
    }
    if (!eventId) {
      toast.error(
        `Identifiant d'événement manquant (${config.envVarName}).`,
      );
      return;
    }

    setSubmitting(true);
    try {
      const registration = await registrationService.rattrapage({
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email || undefined,
        phone: form.phone,
        city: form.city,
        country: form.country,
        church: form.church || undefined,
        tshirtSize: form.tshirtSize || undefined,
        pickupLocation: form.pickupLocation || undefined,
        eventId,
        paymentRef: form.paymentRef,
        paymentNetwork: form.paymentNetwork || undefined,
        paymentPhone: form.paymentPhone || undefined,
        paymentAmount: Number(form.paymentAmount) || undefined,
      });
      toast.success(
        `Inscription ${registration.registrationNumber} créée avec succès.`,
      );
      onCreated();
    } catch (error: any) {
      const message = error?.message || "Impossible de créer l'inscription.";
      toast.error(message);
      console.error(error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-royal-600" />
            Rattrapage d'un paiement
          </DialogTitle>
          <DialogDescription>
            Créez une inscription à partir d'une référence de paiement FeexPay
            déjà confirmée (ex. paiement Celtiis non enregistré).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          <div>
            <Label htmlFor="rt-paymentRef" className="field-label">
              Référence de paiement FeexPay{" "}
              <span className="required-star">*</span>
            </Label>
            <Input
              id="rt-paymentRef"
              className="font-mono text-xs"
              placeholder="AG_20260917_..."
              value={form.paymentRef}
              onChange={(e) => set("paymentRef")(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="rt-lastName" className="field-label">
                Nom <span className="required-star">*</span>
              </Label>
              <Input
                id="rt-lastName"
                value={form.lastName}
                onChange={(e) => set("lastName")(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="rt-firstName" className="field-label">
                Prénom(s) <span className="required-star">*</span>
              </Label>
              <Input
                id="rt-firstName"
                value={form.firstName}
                onChange={(e) => set("firstName")(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="rt-email" className="field-label">
                Email
              </Label>
              <Input
                id="rt-email"
                type="email"
                value={form.email}
                onChange={(e) => set("email")(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="rt-phone" className="field-label">
                Téléphone <span className="required-star">*</span>
              </Label>
              <Input
                id="rt-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => set("phone")(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="rt-city" className="field-label">
                Ville <span className="required-star">*</span>
              </Label>
              <Input
                id="rt-city"
                value={form.city}
                onChange={(e) => set("city")(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="rt-country" className="field-label">
                Pays
              </Label>
              <Input
                id="rt-country"
                value={form.country}
                onChange={(e) => set("country")(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="rt-church" className="field-label">
              Église / Organisation
            </Label>
            <Input
              id="rt-church"
              value={form.church}
              onChange={(e) => set("church")(e.target.value)}
            />
          </div>

          <div
            className={`grid grid-cols-1 gap-4 ${
              config.withTshirt ? "sm:grid-cols-2" : ""
            }`}
          >
            {config.withTshirt && (
            <div>
              <Label htmlFor="rt-tshirt" className="field-label">
                Taille de t-shirt
              </Label>
              <Select value={form.tshirtSize} onValueChange={set("tshirtSize")}>
                <SelectTrigger id="rt-tshirt">
                  <SelectValue placeholder="Choisir la taille" />
                </SelectTrigger>
                <SelectContent>
                  {TSHIRT_SIZES.map((size) => (
                    <SelectItem key={size} value={size}>
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            )}
            <div>
              <Label htmlFor="rt-pickup" className="field-label">
                Lieu de prise en charge
              </Label>
              <Select
                value={form.pickupLocation}
                onValueChange={set("pickupLocation")}
              >
                <SelectTrigger id="rt-pickup">
                  <SelectValue placeholder="Choisir le lieu" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {PICKUP_LOCATIONS.map((location) => (
                    <SelectItem key={location} value={location}>
                      {location}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="rt-network" className="field-label">
                Réseau de paiement
              </Label>
              <Select
                value={form.paymentNetwork}
                onValueChange={set("paymentNetwork")}
              >
                <SelectTrigger id="rt-network">
                  <SelectValue placeholder="Choisir le réseau" />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_NETWORKS.map((network) => (
                    <SelectItem key={network.value} value={network.value}>
                      {network.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="rt-paymentPhone" className="field-label">
                Numéro Mobile Money
              </Label>
              <Input
                id="rt-paymentPhone"
                type="tel"
                value={form.paymentPhone}
                onChange={(e) => set("paymentPhone")(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="rt-amount" className="field-label">
              Montant payé (FCFA)
            </Label>
            <Input
              id="rt-amount"
              type="number"
              min={0}
              value={form.paymentAmount}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  paymentAmount: Number(e.target.value),
                }))
              }
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose} disabled={submitting}>
              Annuler
            </Button>
            <Button
              variant="royal"
              loading={submitting}
              className="gap-1.5"
              onClick={handleSubmit}
            >
              <UserPlus className="w-4 h-4" />
              Créer l'inscription
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}