"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  Crown,
  Flame,
  LogOut,
  Menu,
  MessageSquareHeart,
  MoonStar,
  Music,
  ScanLine,
  UserSearch,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { LoadingState } from "@/components/shared/LoadingState";
import type { AdminUser } from "@/services/auth.service";

type AdminLink = { href: AdminSection; label: string; icon: LucideIcon };

export type AdminSection =
  | "/admin/scanner"
  | "/admin/worship"
  | "/admin/jeunes"
  | "/admin/camp"
  | "/admin/seminaire"
  | "/admin/conference"
  | "/admin/leaders"
  | "/admin/suggestions"
  | "/admin/recruitments";

const ADMIN_GROUPS: { title: string; links: AdminLink[] }[] = [
  {
    title: "Contrôle d'accès",
    links: [{ href: "/admin/scanner", label: "Scanner les billets", icon: ScanLine }],
  },
  {
    title: "Événements payants",
    links: [
      { href: "/admin/worship", label: "Worship & Praise", icon: Music },
      { href: "/admin/jeunes", label: "Jeûne des Jeunes", icon: Flame },
    ],
  },
  {
    title: "Événements gratuits",
    links: [
      { href: "/admin/leaders", label: "Conférence des Leaders", icon: Crown },
      { href: "/admin/camp", label: "Camp", icon: MoonStar },
      { href: "/admin/seminaire", label: "Séminaire", icon: Users },
      { href: "/admin/conference", label: "Conférence Pro", icon: Briefcase },
    ],
  },
  {
    title: "Gestion",
    links: [
      { href: "/admin/suggestions", label: "Suggestions", icon: MessageSquareHeart },
      { href: "/admin/recruitments", label: "Recrutements", icon: UserSearch },
    ],
  },
];

function Sidebar({
  active,
  user,
  onLogout,
  onNavigate,
}: {
  active: AdminSection;
  user: AdminUser | null;
  onLogout: () => void;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col bg-gray-950 text-gray-300">
      <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt=""
          className="h-8 w-8 rounded-lg bg-white object-contain p-0.5"
        />
        <div className="leading-tight">
          <p className="text-sm font-bold tracking-wide text-white">EBENEZER 2026</p>
          <p className="text-[11px] text-gray-400">Administration</p>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {ADMIN_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
              {group.title}
            </p>
            <ul className="space-y-0.5">
              {group.links.map(({ href, label, icon: Icon }) => {
                const isActive = href === active;
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-white/10 text-white"
                          : "text-gray-400 hover:bg-white/5 hover:text-gray-100",
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          isActive ? "text-royal-400" : "text-gray-500",
                        )}
                      />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-royal-600 text-xs font-bold text-white">
            {(user?.email ?? "A").slice(0, 2).toUpperCase()}
          </div>
          <p className="min-w-0 flex-1 truncate text-xs text-gray-300">{user?.email}</p>
          <button
            type="button"
            onClick={onLogout}
            title="Déconnexion"
            aria-label="Déconnexion"
            className="rounded-md p-1.5 text-gray-400 hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Mise en page commune des pages admin : barre latérale (tiroir sur mobile)
 * et en-tête de page avec titre, sous-titre et actions.
 */
export function AdminShell({
  section,
  title,
  subtitle,
  icon,
  actions,
  user,
  isChecking = false,
  onLogout,
  narrow = false,
  children,
}: {
  section: AdminSection;
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  user: AdminUser | null;
  isChecking?: boolean;
  onLogout: () => void;
  /** Contenu étroit et centré (scanner, contrôle d'un billet). */
  narrow?: boolean;
  children: ReactNode;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => setDrawerOpen(false), [pathname]);

  const width = narrow ? "max-w-2xl" : "max-w-7xl";

  return (
    <div className="min-h-screen bg-gray-50">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        <Sidebar active={section} user={user} onLogout={onLogout} />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Fermer le menu"
            className="absolute inset-0 bg-black/50"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-xl">
            <Sidebar
              active={section}
              user={user}
              onLogout={onLogout}
              onNavigate={() => setDrawerOpen(false)}
            />
            <button
              type="button"
              aria-label="Fermer le menu"
              onClick={() => setDrawerOpen(false)}
              className="absolute right-3 top-4 rounded-md p-1.5 text-gray-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-gray-200 bg-white/95 backdrop-blur">
          <div
            className={cn(
              "mx-auto flex min-h-16 flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6",
              width,
            )}
          >
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Ouvrir le menu"
              className="-ml-1 rounded-md p-1.5 text-gray-600 hover:bg-gray-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="flex items-center gap-2 text-base font-semibold text-gray-900 sm:text-lg">
                {icon && (
                  <span className="shrink-0 text-royal-600 [&>svg]:h-5 [&>svg]:w-5">
                    {icon}
                  </span>
                )}
                <span className="truncate">{title}</span>
              </h1>
              {subtitle && (
                <p className="mt-0.5 truncate text-xs text-gray-500">{subtitle}</p>
              )}
            </div>
            {actions && (
              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                {actions}
              </div>
            )}
          </div>
        </header>

        <main className={cn("mx-auto px-4 py-6 sm:px-6", width)}>
          {isChecking ? (
            <LoadingState message="Vérification de la session..." />
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
