import { BadgePercent, CircleDollarSign, ReceiptText } from "lucide-react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { ModuleHero } from "@/components/layout/module-hero";
import { PageTransition } from "@/components/layout/page-transition";
import { StatCard } from "@/components/dashboard/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/crm/status-badge";
import { requireModuleAccess } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { quoteScope, salesOpportunityScope } from "@/lib/scopes";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function FinancialPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const status = params.status && params.status !== "Todos" ? params.status : undefined;
  const from = safeDate(params.from);
  const to = safeDate(params.to, true);
  const quickRanges = buildQuickRanges();
  const currentUser = await requireModuleAccess("financiero");
  const dateFilter = from || to ? { createdAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {};
  const quoteFilters = [quoteScope(currentUser), dateFilter, status ? { status } : {}];
  const [quotes, wonQuotes, wonOpportunities] = await Promise.all([
    prisma.quote.findMany({
      where: { AND: quoteFilters },
      orderBy: { createdAt: "desc" },
      include: { opportunity: { include: { lead: true } } }
    }),
    prisma.quote.findMany({
      where: { AND: [quoteScope(currentUser), dateFilter, { status: "Aceptada" }] },
      include: { opportunity: { include: { lead: true } } }
    }),
    prisma.opportunity.findMany({
      where: { AND: [salesOpportunityScope(currentUser), { operationCode: { not: null } }] },
      orderBy: { wonAt: "desc" },
      include: { lead: true, stage: true }
    })
  ]);

  const totalQuoted = quotes.reduce((sum, quote) => sum + Number(quote.total), 0);
  const totalCosts = quotes.reduce((sum, quote) => sum + Number(quote.costSubtotal), 0);
  const totalProfit = quotes.reduce((sum, quote) => sum + Number(quote.profit), 0);
  const weightedMargin = totalQuoted > 0 ? (totalProfit / totalQuoted) * 100 : 0;
  const wonRevenue = wonQuotes.reduce((sum, quote) => sum + Number(quote.total), 0);
  const wonProfit = wonQuotes.reduce((sum, quote) => sum + Number(quote.profit), 0);
  const wonMargin = wonRevenue > 0 ? (wonProfit / wonRevenue) * 100 : 0;

  return (
    <AppShell title="Tablero financiero" module="financiero">
      <PageTransition>
        <ModuleHero
          eyebrow="Control financiero comercial"
          title="Rentabilidad clara por cotizacion, evento confirmado y cierre operativo."
          description="Consulta valor cotizado, venta aceptada, utilidad estimada y margen con filtros por periodo y estado comercial."
          metrics={[
            { label: "Venta ganada", value: formatCurrency(wonRevenue), helper: "Cotizaciones aceptadas" },
            { label: "Utilidad ganada", value: formatCurrency(wonProfit), helper: `${wonMargin.toFixed(1)}% margen` },
            { label: "Cotizaciones", value: String(quotes.length), helper: "Histórico actual" },
            { label: "Eventos operativos", value: String(wonOpportunities.length), helper: "Con código generado" }
          ]}
        />

        <form className="mb-6 grid gap-3 rounded-xl border border-[#c3c8c1]/80 bg-white/80 p-4 shadow-estate md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
          <div>
            <label className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Desde</label>
            <input name="from" type="date" defaultValue={params.from ?? ""} className="mt-1.5 h-10 w-full rounded-lg border border-[#c3c8c1] bg-white px-3 text-sm outline-none focus:border-[#775a19]" />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Hasta</label>
            <input name="to" type="date" defaultValue={params.to ?? ""} className="mt-1.5 h-10 w-full rounded-lg border border-[#c3c8c1] bg-white px-3 text-sm outline-none focus:border-[#775a19]" />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Estado cotizacion</label>
            <select name="status" defaultValue={status ?? "Todos"} className="mt-1.5 h-10 w-full rounded-lg border border-[#c3c8c1] bg-white px-3 text-sm outline-none focus:border-[#775a19]">
              {["Todos", "Borrador", "Enviada", "Aceptada", "Rechazada", "Vencida"].map((option) => <option key={option}>{option}</option>)}
            </select>
          </div>
          <button className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary/90">Filtrar</button>
        </form>

        <div className="mb-6 flex flex-wrap gap-2">
          {quickRanges.map((range) => (
            <Link key={range.label} href={`/financiero?from=${range.from}&to=${range.to}${status ? `&status=${encodeURIComponent(status)}` : ""}`} className="rounded-lg border border-[#c3c8c1]/80 bg-white px-3 py-2 text-sm font-semibold text-primary transition hover:bg-[#fff6df]">
              {range.label}
            </Link>
          ))}
          <Link href="/financiero" className="rounded-lg border border-[#c3c8c1]/80 bg-white px-3 py-2 text-sm font-semibold text-primary transition hover:bg-[#fff6df]">
            Ver todo
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Venta cotizada" value={formatCurrency(totalQuoted)} helper="Total de cotizaciones" icon="wallet" index={0} />
          <StatCard title="Costo estimado" value={formatCurrency(totalCosts)} helper="Base operativa estimada" icon="file" index={1} />
          <StatCard title="Utilidad proyectada" value={formatCurrency(totalProfit)} helper="Venta menos costos" icon="trending" index={2} />
          <StatCard title="Margen promedio" value={`${weightedMargin.toFixed(1)}%`} helper="Sobre venta neta" icon="todo" index={3} />
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <Card>
            <CardHeader>
              <CardTitle>Cotizaciones y margen</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {quotes.map((quote) => (
                <Link key={quote.id} href={`/cotizaciones/${quote.id}/pdf`} className="grid gap-3 rounded-lg border bg-white p-4 transition hover:border-[#775a19] hover:bg-[#fbf9f8] md:grid-cols-[1fr_120px_120px_90px] md:items-center">
                  <div>
                    <p className="font-medium">{quote.quoteNumber} · {quote.title}</p>
                    <p className="text-sm text-muted-foreground">{quote.opportunity.lead.fullName} · {quote.opportunity.lead.eventType}</p>
                  </div>
                  <div className="text-sm"><p className="text-muted-foreground">Venta</p><p className="font-semibold">{formatCurrency(Number(quote.total))}</p></div>
                  <div className="text-sm"><p className="text-muted-foreground">Utilidad</p><p className="font-semibold">{formatCurrency(Number(quote.profit))}</p></div>
                  <div className="text-right"><StatusBadge value={quote.status} /><p className="mt-1 text-sm font-semibold">{Number(quote.marginPercent).toFixed(1)}%</p></div>
                </Link>
              ))}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="p-5">
              <div className="flex items-center gap-3">
                <CircleDollarSign className="h-5 w-5 text-primary" />
                <div><p className="text-sm text-muted-foreground">Venta ganada</p><p className="text-2xl font-semibold">{formatCurrency(wonRevenue)}</p></div>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <BadgePercent className="h-5 w-5 text-primary" />
                <div><p className="text-sm text-muted-foreground">Utilidad ganada</p><p className="text-2xl font-semibold">{formatCurrency(wonProfit)}</p></div>
              </div>
            </Card>
            <Card>
              <CardHeader><CardTitle>Eventos enviados a operación</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {wonOpportunities.map((opportunity) => (
                  <Link key={opportunity.id} href={`/operacion/${opportunity.id}`} className="block rounded-lg border bg-white p-4 transition hover:border-[#775a19] hover:bg-[#fbf9f8]">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium">{opportunity.operationCode}</p>
                      <ReceiptText className="h-4 w-4 text-primary" />
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{opportunity.title} · {opportunity.lead.fullName}</p>
                    <p className="mt-2 text-xs text-muted-foreground">{opportunity.operationalStatus ?? "Pendiente de planeación"}</p>
                  </Link>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </PageTransition>
    </AppShell>
  );
}

function safeDate(value?: string, endOfDay = false) {
  if (!value) return undefined;
  const date = new Date(`${value}T${endOfDay ? "23:59:59" : "00:00:00"}`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function buildQuickRanges() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const quarterStartMonth = Math.floor(now.getMonth() / 3) * 3;
  const quarterStart = new Date(now.getFullYear(), quarterStartMonth, 1);
  const quarterEnd = new Date(now.getFullYear(), quarterStartMonth + 3, 0);

  return [
    { label: "Mes actual", from: toInputDate(monthStart), to: toInputDate(monthEnd) },
    { label: "Trimestre actual", from: toInputDate(quarterStart), to: toInputDate(quarterEnd) }
  ];
}

function toInputDate(date: Date) {
  return date.toISOString().slice(0, 10);
}
