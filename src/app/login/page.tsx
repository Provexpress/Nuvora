import { ArrowRight, Building2, LockKeyhole, ShieldCheck, Sparkles } from "lucide-react";
import { login } from "@/actions/auth";
import { Card } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/submit-button";

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const hasError = params.error === "credenciales";
  const expired = params.expired === "1";

  return (
    <main className="grid min-h-screen place-items-center px-4 py-8">
      <div className="grid w-full max-w-6xl overflow-hidden rounded-2xl border border-[#c3c8c1]/80 bg-white/85 shadow-soft backdrop-blur md:grid-cols-[1.08fr_0.92fr]">
        <section className="relative overflow-hidden bg-primary p-10 text-white">
          <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#fed488]/20 to-transparent" />
          <div className="relative">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#fed488] text-[#5d4201]">
              <Building2 className="h-6 w-6" />
            </div>
            <p className="mt-12 text-xs font-bold uppercase tracking-[0.24em] text-[#fed488]">Nuvora</p>
            <h1 className="mt-3 max-w-lg font-display text-5xl font-semibold leading-tight tracking-normal text-white">
              CRM comercial y operativo para eventos memorables.
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-7 text-white/75">
              Plataforma interna para Hacienda La Julieta, desarrollada por Provexpress para conectar leads, pipeline, cotizaciones, reservas,
              alistamiento, alimentacion, operacion y rentabilidad en un solo flujo.
            </p>
            <div className="mt-10 grid gap-3 rounded-xl border border-white/15 bg-white/10 p-4 text-sm text-white/80">
              <p>Lead nuevo {"->"} pipeline comercial {"->"} cotizacion {"->"} evento confirmado {"->"} alistamiento {"->"} cierre operativo.</p>
              <p>Roles disponibles: Administrador, Comercial y Operativo.</p>
            </div>
          </div>
        </section>
        <section className="p-8 md:p-10">
          <Card className="border-0 bg-transparent p-0 shadow-none">
            <div className="mb-8">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#fff6df] text-[#775a19]">
                <LockKeyhole className="h-5 w-5" />
              </div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#775a19]">Acceso privado</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-primary">Ingreso al CRM</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Accede con tu usuario asignado para ver solo los modulos de tu rol.
              </p>
            </div>
            <form action={login} className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-primary">Correo</label>
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="usuario@empresa.com"
                  className="mt-1.5 h-11 w-full rounded-lg border border-[#c3c8c1] bg-white/90 px-3 text-sm outline-none transition focus:border-[#775a19] focus:ring-4 focus:ring-[#fed488]/25"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-primary">Clave</label>
                <input
                  name="password"
                  autoComplete="current-password"
                  placeholder="Clave asignada"
                  type="password"
                  className="mt-1.5 h-11 w-full rounded-lg border border-[#c3c8c1] bg-white/90 px-3 text-sm outline-none transition focus:border-[#775a19] focus:ring-4 focus:ring-[#fed488]/25"
                />
              </div>
              {hasError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  Correo o clave incorrectos.
                </div>
              )}
              {expired && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  Tu sesion expiro o no esta activa. Ingresa nuevamente para continuar.
                </div>
              )}
              <SubmitButton className="w-full" pendingText="Ingresando...">
                Entrar al CRM
                <ArrowRight className="h-4 w-4" />
              </SubmitButton>
            </form>
            <div className="mt-6 rounded-xl border border-[#c3c8c1]/80 bg-[#fbf9f8] p-4 text-sm text-muted-foreground">
              <p className="flex items-center gap-2 font-semibold text-primary">
                <ShieldCheck className="h-4 w-4 text-[#775a19]" />
                Acceso por rol
              </p>
              <p className="mt-2">Las credenciales de demostracion y produccion se entregan por canal interno autorizado.</p>
            </div>
            <div className="mt-4 flex items-center gap-2 rounded-full border border-[#fed488]/80 bg-[#fff6df] px-3 py-2 text-xs font-semibold text-[#5d4201]">
              <Sparkles className="h-3.5 w-3.5" />
              Nuvora para operación de eventos
            </div>
          </Card>
        </section>
      </div>
    </main>
  );
}
