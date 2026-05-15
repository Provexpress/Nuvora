"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
import {
  BarChart3,
  Building2,
  BriefcaseBusiness,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  KanbanSquare,
  LayoutDashboard,
  LineChart,
  ListChecks,
  Settings,
  Tags,
  Users,
  UserRoundCheck,
  UserRoundPlus,
  WalletCards
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AppModule, getNavigationForRole } from "@/lib/permissions";

const icons: Record<AppModule, ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  clientes: Building2,
  asignaciones: UserRoundCheck,
  reportes: LineChart,
  comercial: BriefcaseBusiness,
  leads: UserRoundPlus,
  pipeline: KanbanSquare,
  cotizaciones: ListChecks,
  operacion: ClipboardList,
  alistamiento: ClipboardCheck,
  agenda: CalendarDays,
  financiero: WalletCards,
  catalogo: Tags,
  usuarios: Users,
  configuracion: Settings
};

export function Sidebar({ roleName, clientName }: { roleName: string; clientName?: string | null }) {
  const pathname = usePathname();
  const sections = getNavigationForRole(roleName);

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 overflow-hidden border-r border-[#153924] bg-[#061b0e] text-white shadow-2xl lg:block">
      <div className="absolute inset-x-0 top-0 h-56 bg-[radial-gradient(circle_at_top_left,rgba(254,212,136,0.18),transparent_17rem)]" />
      <div className="relative flex h-24 items-center gap-3 border-b border-white/10 px-5">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fed488] text-[#5d4201] shadow-estate">
          <BarChart3 className="h-5 w-5" />
        </div>
        <div>
          <p className="font-display text-xl font-semibold leading-tight text-white">Nuvora</p>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#fed488]">Event CRM</p>
          <p className="mt-0.5 max-w-40 truncate text-xs text-white/55">{clientName ?? "Provexpress"}</p>
        </div>
      </div>
      <nav className="relative h-[calc(100vh-6rem)] space-y-5 overflow-y-auto p-3 scrollbar-thin">
        {sections.map((section) => (
          <div key={section.label}>
            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#fed488]/70">{section.label}</p>
            <div className="space-y-1">
              {section.items.map((item) => {
                const active = pathname.startsWith(item.href);
                const Icon = icons[item.module];

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition",
                      active
                        ? "bg-[#fed488] text-[#5d4201] shadow-sm"
                        : "text-white/68 hover:bg-white/8 hover:text-white"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
}
