import Link from "next/link";
import { Bell, Building2, LogOut, Search, ShieldCheck, Sparkles } from "lucide-react";
import { logout } from "@/actions/auth";
import { AuthUser } from "@/lib/auth";
import { initials } from "@/lib/utils";

export function Topbar({ title, user }: { title: string; user: AuthUser }) {
  return (
    <header className="sticky top-0 z-20 border-b border-[#c3c8c1]/70 bg-[#fbf9f8]/90 backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between gap-4 px-4 lg:px-10">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#775a19]">CRM interno</p>
            <span className="hidden rounded-full border border-[#b4cdb8] bg-[#e9efe7] px-2.5 py-0.5 text-[11px] font-semibold text-primary md:inline-flex">
              Aplicacion activa
            </span>
          </div>
          <h1 className="truncate text-xl font-semibold tracking-tight text-primary">{title}</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden h-10 min-w-72 items-center gap-2 rounded-full border border-[#c3c8c1]/80 bg-white/70 px-3 text-sm text-muted-foreground shadow-sm md:flex">
            <Search className="h-4 w-4" />
            Buscar cliente, cotizacion, reserva o codigo
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-[#c3c8c1]/80 bg-white/75 px-3 py-2 text-xs font-semibold text-[#40473f] xl:flex">
            <Sparkles className="h-3.5 w-3.5 text-[#775a19]" />
            {user.activeClient?.name ?? "Sin cliente activo"}
          </div>
          {user.role.name === "Administrador" && (
            <Link
              href="/clientes"
              className="hidden h-10 items-center gap-2 rounded-lg border border-[#c3c8c1]/80 bg-white/80 px-3 text-sm font-semibold text-[#40473f] shadow-sm transition hover:-translate-y-0.5 hover:bg-white md:inline-flex"
            >
              <Building2 className="h-4 w-4" />
              Clientes
            </Link>
          )}
          <button className="rounded-lg border border-[#c3c8c1]/80 bg-white/80 p-2.5 text-muted-foreground shadow-sm transition hover:bg-white" aria-label="Notificaciones">
            <Bell className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2 rounded-full border border-[#c3c8c1]/80 bg-white/80 px-2 py-1.5 shadow-sm">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#fed488] text-xs font-bold text-[#5d4201]">{initials(user.name)}</div>
            <div className="hidden leading-tight md:block">
              <p className="text-sm font-semibold text-primary">{user.name}</p>
              <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <ShieldCheck className="h-3 w-3" />
                {user.role.name}
              </p>
            </div>
          </div>
          <form action={logout}>
            <button className="rounded-lg border border-[#c3c8c1]/80 bg-white/80 p-2.5 text-muted-foreground shadow-sm transition hover:bg-white" aria-label="Cerrar sesion">
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
