import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { ArrowLeft, CalendarClock, FileText, MessageSquare, PhoneCall, UserRound } from "lucide-react";
import { createOpportunityNote } from "@/actions/notes";
import { StageSelect } from "@/components/pipeline/stage-select";
import { StatusBadge } from "@/components/crm/status-badge";
import { AppShell } from "@/components/layout/app-shell";
import { PageTransition } from "@/components/layout/page-transition";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { requireModuleAccess } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canUseClient, canUseCommercialRecord, isAdmin } from "@/lib/scopes";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OpportunityDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const currentUser = await requireModuleAccess("pipeline");
  const [opportunity, stages] = await Promise.all([
    prisma.opportunity.findUnique({
      where: { id },
      include: {
        lead: { include: { assignedUser: true } },
        stage: true,
        assignedUser: true,
        quotes: { include: { items: true }, orderBy: { createdAt: "desc" } },
        reservations: { include: { space: true }, orderBy: { reservationDate: "asc" } },
        activities: { include: { user: true }, orderBy: { activityDate: "asc" } },
        timelineNotes: { include: { author: true }, orderBy: { createdAt: "desc" } }
      }
    }),
    prisma.pipelineStage.findMany({ orderBy: { order: "asc" } })
  ]);

  if (!opportunity) notFound();
  if (!canUseClient(currentUser, opportunity.lead.clientId)) notFound();
  if (!isAdmin(currentUser) && !canUseCommercialRecord(currentUser, opportunity.assignedUserId) && !canUseCommercialRecord(currentUser, opportunity.lead.assignedUserId)) notFound();

  const acceptedQuote = opportunity.quotes.find((quote) => quote.status === "Aceptada");
  const pendingActivities = opportunity.activities.filter((activity) => activity.status === "Pendiente");
  const reservation = opportunity.reservations[0];
  const locked = Boolean(opportunity.operationCode || opportunity.operationalStatus || opportunity.closedAt);

  return (
    <AppShell title="Detalle de oportunidad" module="pipeline">
      <PageTransition>
        <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <Button asChild variant="outline">
            <Link href="/pipeline"><ArrowLeft className="h-4 w-4" /> Pipeline</Link>
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href={`/leads/${opportunity.leadId}`}>Ficha del cliente</Link>
            </Button>
            <Button asChild>
              <Link href={`/cotizaciones?opportunityId=${opportunity.id}`}><FileText className="h-4 w-4" /> Crear cotizacion</Link>
            </Button>
          </div>
        </div>

        <section className="mb-6 rounded-xl border bg-white p-6 shadow-estate">
          <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
            <div>
              <div className="mb-3 flex flex-wrap gap-2">
                <StatusBadge value={opportunity.stage.name} />
                <StatusBadge value={opportunity.priority} />
                {opportunity.operationCode && <StatusBadge value={opportunity.operationCode} />}
              </div>
              <h1 className="text-2xl font-semibold tracking-normal">{opportunity.title}</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {opportunity.lead.fullName} - {opportunity.lead.eventType} - {opportunity.lead.peopleCount} invitados
              </p>
              <div className="mt-5 grid gap-3 md:grid-cols-3">
                <Info icon={<UserRound className="h-4 w-4" />} label="Responsable" value={opportunity.assignedUser?.name ?? opportunity.lead.assignedUser?.name ?? "Sin asignar"} />
                <Info icon={<CalendarClock className="h-4 w-4" />} label="Fecha tentativa" value={opportunity.lead.estimatedDate ? format(opportunity.lead.estimatedDate, "dd MMM yyyy", { locale: es }) : "Por definir"} />
                <Info icon={<PhoneCall className="h-4 w-4" />} label="Contacto" value={`${opportunity.lead.phone} / ${opportunity.lead.email}`} />
              </div>
            </div>
            <Card className="p-5">
              <p className="text-sm font-semibold text-muted-foreground">Valor estimado</p>
              <p className="mt-2 text-3xl font-semibold text-primary">{formatCurrency(Number(opportunity.estimatedValue))}</p>
              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Cambiar etapa</p>
                <StageSelect opportunityId={opportunity.id} currentStageId={opportunity.stageId} stages={stages.map((stage) => ({ id: stage.id, name: stage.name }))} disabled={locked} />
                {locked && <p className="mt-2 text-xs text-muted-foreground">La oportunidad ya esta en operacion o cerrada.</p>}
              </div>
            </Card>
          </div>
        </section>

        <div className="grid gap-6 xl:grid-cols-[1fr_0.9fr]">
          <Card className="p-5">
            <h2 className="font-semibold">Cotizaciones</h2>
            <div className="mt-4 space-y-3">
              {opportunity.quotes.length === 0 ? <Empty text="Aun no hay cotizaciones para esta oportunidad." /> : opportunity.quotes.map((quote) => (
                <div key={quote.id} className="rounded-lg border bg-slate-50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{quote.quoteNumber}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{quote.items.length} items - {formatCurrency(Number(quote.total))}</p>
                    </div>
                    <StatusBadge value={quote.status} />
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button asChild size="sm" variant="outline"><Link href={`/cotizaciones/${quote.id}/pdf`} target="_blank">PDF</Link></Button>
                    {quote.id === acceptedQuote?.id && opportunity.operationCode && (
                      <Button asChild size="sm"><Link href={`/operacion/${opportunity.id}`}>Ver evento confirmado</Link></Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="font-semibold">Agenda y reserva</h2>
            <div className="mt-4 space-y-3">
              {reservation && (
                <div className="rounded-lg border bg-slate-50 p-4">
                  <p className="font-semibold">{reservation.space?.name ?? "Espacio por definir"}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{format(reservation.reservationDate, "dd MMM yyyy", { locale: es })} - {reservation.startTime} a {reservation.endTime}</p>
                  <StatusBadge value={reservation.status} />
                </div>
              )}
              {pendingActivities.length === 0 ? <Empty text="No hay actividades pendientes." /> : pendingActivities.slice(0, 4).map((activity) => (
                <div key={activity.id} className="rounded-lg border bg-slate-50 p-4">
                  <p className="font-semibold">{activity.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{activity.user.name} - {format(activity.activityDate, "dd MMM p", { locale: es })}</p>
                  {activity.description && <p className="mt-2 text-sm text-muted-foreground">{activity.description}</p>}
                </div>
              ))}
              <Button asChild variant="outline" className="w-full"><Link href="/agenda">Agendar seguimiento</Link></Button>
            </div>
          </Card>
        </div>

        <Card className="mt-6 p-5">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-primary/10 p-2 text-primary"><MessageSquare className="h-5 w-5" /></div>
            <div>
              <h2 className="font-semibold">Bitacora de oportunidad</h2>
              <p className="text-sm text-muted-foreground">Notas internas para trazabilidad comercial y operativa.</p>
            </div>
          </div>
          <form action={createOpportunityNote.bind(null, opportunity.id)} className="mt-4 grid gap-3">
            <Textarea name="content" placeholder="Registrar acuerdo, cambio de etapa, riesgo o siguiente paso..." required />
            <div className="flex justify-end"><SubmitButton pendingText="Guardando...">Guardar nota</SubmitButton></div>
          </form>
          <div className="mt-4 space-y-3">
            {opportunity.timelineNotes.length === 0 ? <Empty text="Sin notas internas aun." /> : opportunity.timelineNotes.map((note) => (
              <div key={note.id} className="rounded-lg border bg-slate-50 p-4">
                <p className="text-sm">{note.content}</p>
                <p className="mt-2 text-xs text-muted-foreground">{note.author.name} - {format(note.createdAt, "dd MMM yyyy p", { locale: es })}</p>
              </div>
            ))}
          </div>
        </Card>
      </PageTransition>
    </AppShell>
  );
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-md border bg-slate-50 p-3">
      <p className="flex items-center gap-2 text-xs text-muted-foreground">{icon}{label}</p>
      <p className="mt-1 truncate text-sm font-semibold">{value}</p>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="rounded-lg border border-dashed bg-slate-50 p-5 text-center text-sm text-muted-foreground">{text}</div>;
}
