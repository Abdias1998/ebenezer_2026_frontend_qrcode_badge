"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { Html5Qrcode } from "html5-qrcode";
import {
  AlertTriangle,
  CameraOff,
  CheckCircle2,
  ScanLine,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminShell } from "@/components/shared/AdminNav";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { attendanceService } from "@/services/attendance.service";
import { cn } from "@/lib/utils";
import { SCAN_EVENTS, formatClock, wordingFor } from "@/features/admin/scanEvents";
import {
  TicketResultCard,
  type TicketCheck,
} from "@/features/admin/components/TicketResultCard";

const READER_ELEMENT_ID = "qr-reader";
/** Le même QR reste souvent devant la caméra : on l'ignore pendant ce délai. */
const SAME_CODE_COOLDOWN_MS = 4_000;
const HISTORY_SIZE = 12;

type Mode = "check-in" | "verify";

const MODES: { value: Mode; label: string }[] = [
  { value: "check-in", label: "Scanner et valider" },
  { value: "verify", label: "Vérifier seulement" },
];

interface HistoryEntry {
  at: number;
  check: TicketCheck;
}

/** Bip sonore : l'agent n'a pas toujours les yeux sur l'écran. */
function beep(kind: "ok" | "warn" | "error") {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    const tones: [number, number][] =
      kind === "ok"
        ? [[880, 0.15]]
        : kind === "warn"
          ? [
              [520, 0.15],
              [520, 0.15],
            ]
          : [[200, 0.45]];
    let t = ctx.currentTime;
    for (const [freq, duration] of tones) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === "error" ? "square" : "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + duration);
      t += duration + 0.08;
    }
    setTimeout(() => ctx.close().catch(() => {}), 1500);
  } catch {
    // Pas de son disponible : la vibration et l'écran suffisent.
  }
  navigator.vibrate?.(
    kind === "ok" ? 120 : kind === "warn" ? [80, 60, 80] : [250, 80, 250],
  );
}

function signalFor(check: TicketCheck): "ok" | "warn" | "error" {
  if (check.kind === "error") return "error";
  return check.data.outcome === "already-checked-in" ? "warn" : "ok";
}

export function ScannerClient() {
  const { user, isChecking, logout } = useAdminAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const eventId = searchParams.get("event") || SCAN_EVENTS[0]?.id || "";
  const wording = wordingFor(eventId);

  const [mode, setMode] = useState<Mode>("check-in");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraAttempt, setCameraAttempt] = useState(0);
  const [current, setCurrent] = useState<TicketCheck | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [confirming, setConfirming] = useState(false);

  const busyRef = useRef(false);
  const lastCodeRef = useRef<{ text: string; at: number }>({ text: "", at: 0 });
  const handleDecodedRef = useRef<(text: string) => void>(() => {});

  const record = (check: TicketCheck) => {
    setCurrent(check);
    setHistory((h) => [{ at: Date.now(), check }, ...h].slice(0, HISTORY_SIZE));
    beep(signalFor(check));
  };

  handleDecodedRef.current = async (text: string) => {
    const now = Date.now();
    if (busyRef.current) return;
    if (
      text === lastCodeRef.current.text &&
      now - lastCodeRef.current.at < SAME_CODE_COOLDOWN_MS
    ) {
      return;
    }
    busyRef.current = true;
    lastCodeRef.current = { text, at: now };

    try {
      const data =
        mode === "verify"
          ? await attendanceService.verify(text, eventId)
          : await attendanceService.scan(text, eventId);
      record({ kind: "result", data });
    } catch (error: any) {
      record({ kind: "error", message: error?.message || "QR code non reconnu." });
    } finally {
      busyRef.current = false;
    }
  };

  const confirmCheckIn = async (registrationId: string) => {
    setConfirming(true);
    try {
      const data = await attendanceService.checkIn(registrationId, eventId);
      record({ kind: "result", data });
    } catch (error: any) {
      record({ kind: "error", message: error?.message || "Validation impossible." });
    } finally {
      setConfirming(false);
    }
  };

  const ready = !isChecking && !!user && !!eventId;

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    let scanner: Html5Qrcode | null = null;
    setCameraError(null);

    (async () => {
      const { Html5Qrcode } = await import("html5-qrcode");
      if (cancelled) return;
      scanner = new Html5Qrcode(READER_ELEMENT_ID);
      try {
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          (text) => handleDecodedRef.current(text),
          () => {},
        );
        if (cancelled) await scanner.stop().catch(() => {});
      } catch (error) {
        if (!cancelled) {
          setCameraError(error instanceof Error ? error.message : String(error));
        }
      }
    })();

    return () => {
      cancelled = true;
      if (scanner?.isScanning) {
        scanner.stop().catch(() => {});
      }
    };
  }, [ready, cameraAttempt]);

  const counts = history.reduce(
    (acc, { check }) => {
      if (check.kind === "error") acc.refused++;
      else if (check.data.outcome === "already-checked-in") acc.already++;
      else if (check.data.outcome === "checked-in") acc.validated++;
      return acc;
    },
    { validated: 0, already: 0, refused: 0 },
  );

  return (
    <AdminShell
      section="/admin/scanner"
      title={wording.scannerTitle}
      subtitle={SCAN_EVENTS.find((e) => e.id === eventId)?.name}
      icon={<ScanLine />}
      user={user}
      isChecking={isChecking}
      onLogout={logout}
      narrow
    >
      <div className="space-y-4">
        {SCAN_EVENTS.length === 0 ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            Aucun événement configuré : renseignez{" "}
            <code className="font-mono text-xs">NEXT_PUBLIC_WORSHIP_EVENT_ID</code>{" "}
            (ou l&apos;identifiant d&apos;un autre événement).
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-500">
                Événement contrôlé
              </span>
              <select
                value={eventId}
                onChange={(e) => {
                  setCurrent(null);
                  router.replace(`/admin/scanner?event=${e.target.value}`);
                }}
                className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 focus:border-royal-500 focus:outline-none focus:ring-2 focus:ring-royal-200"
              >
                {SCAN_EVENTS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </label>
            <div>
              <span className="mb-1 block text-xs font-medium text-gray-500">Mode</span>
              <div className="grid h-10 grid-cols-2 rounded-lg border border-gray-300 bg-gray-100 p-0.5 text-sm font-medium">
                {MODES.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setMode(value);
                      setCurrent(null);
                    }}
                    className={cn(
                      "truncate rounded-md px-2 transition-colors",
                      mode === value
                        ? "bg-white text-gray-900 shadow-sm"
                        : "text-gray-500 hover:text-gray-800",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <p className="text-xs text-gray-500">
          {mode === "check-in"
            ? `Chaque billet valide scanné est enregistré comme « ${wording.done.toLowerCase()} ». Un second scan du même billet est signalé en orange.`
            : "Le scan affiche l'état du billet (valide, déjà scanné, invalide) sans rien enregistrer."}
        </p>

        <div className="relative overflow-hidden rounded-2xl bg-gray-950 shadow-card">
          <div id={READER_ELEMENT_ID} className="w-full" />
          {cameraError && (
            <div className="flex flex-col items-center gap-3 px-6 py-10 text-center text-sm text-gray-200">
              <CameraOff className="h-8 w-8 text-gray-400" />
              <p>
                Impossible d&apos;accéder à la caméra. Autorisez la caméra pour ce
                site (la page doit être ouverte en HTTPS).
              </p>
              <p className="text-xs text-gray-500">{cameraError}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCameraAttempt((n) => n + 1)}
              >
                Réessayer
              </Button>
            </div>
          )}
        </div>

        {current ? (
          <TicketResultCard
            check={current}
            action={
              current.kind === "result" && (
                <Button
                  variant="royal"
                  size="lg"
                  className="w-full"
                  loading={confirming}
                  onClick={() => confirmCheckIn(current.data.registration.id)}
                >
                  <CheckCircle2 className="h-5 w-5" />
                  {wording.action}
                </Button>
              )
            }
          />
        ) : (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-5 py-8 text-center">
            <ShieldCheck className="mx-auto h-8 w-8 text-gray-300" />
            <p className="mt-2 text-sm font-medium text-gray-700">
              En attente d&apos;un billet
            </p>
            <p className="text-xs text-gray-500">
              Présentez le QR code devant la caméra : le verdict s&apos;affiche ici.
            </p>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <Counter label="Validés" value={counts.validated} tone="text-green-700" />
          <Counter label="Déjà scannés" value={counts.already} tone="text-amber-600" />
          <Counter label="Refusés" value={counts.refused} tone="text-red-600" />
        </div>

        {history.length > 0 && (
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
            <p className="border-b border-gray-100 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
              Derniers scans sur cet appareil
            </p>
            <ul className="divide-y divide-gray-100">
              {history.map(({ at, check }) => (
                <HistoryRow key={at} at={at} check={check} />
              ))}
            </ul>
          </div>
        )}
      </div>
    </AdminShell>
  );
}

function Counter({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white px-3 py-3 text-center">
      <p className={cn("text-2xl font-bold tabular-nums", tone)}>{value}</p>
      <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">
        {label}
      </p>
    </div>
  );
}

function HistoryRow({ at, check }: { at: number; check: TicketCheck }) {
  const time = formatClock(new Date(at).toISOString());
  if (check.kind === "error") {
    return (
      <li className="flex items-center gap-3 px-4 py-2.5 text-sm">
        <XCircle className="h-4 w-4 shrink-0 text-red-500" />
        <span className="min-w-0 flex-1 truncate text-gray-700">{check.message}</span>
        <span className="text-xs tabular-nums text-gray-400">{time}</span>
      </li>
    );
  }
  const { data } = check;
  const name = `${data.participant.firstName ?? ""} ${data.participant.lastName ?? ""}`.trim();
  const icon =
    data.outcome === "already-checked-in" ? (
      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
    ) : data.outcome === "checked-in" ? (
      <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" />
    ) : (
      <ShieldCheck className="h-4 w-4 shrink-0 text-navy-600" />
    );
  return (
    <li className="flex items-center gap-3 px-4 py-2.5 text-sm">
      {icon}
      <span className="min-w-0 flex-1 truncate">
        <span className="font-medium text-gray-900">{name || "Participant"}</span>{" "}
        <span className="font-mono text-xs text-gray-400">
          {data.registration.registrationNumber}
        </span>
      </span>
      <span className="text-xs tabular-nums text-gray-400">{time}</span>
    </li>
  );
}
