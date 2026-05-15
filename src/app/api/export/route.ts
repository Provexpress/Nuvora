import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { activityScope, quoteScope, reservationScope, salesLeadScope, salesOpportunityScope } from "@/lib/scopes";

export const dynamic = "force-dynamic";

const allowedTypes = ["leads", "oportunidades", "cotizaciones", "reservas", "tareas"] as const;

export async function GET(request: NextRequest) {
  const user = await requireAuth();
  const type = request.nextUrl.searchParams.get("type") ?? "leads";

  if (!allowedTypes.includes(type as (typeof allowedTypes)[number])) {
    return NextResponse.json({ error: "Tipo de exportacion no soportado." }, { status: 400 });
  }

  const rows = await rowsFor(type, user);
  const csv = toCsv(rows);
  const fileName = `nuvora-${type}-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`
    }
  });
}

async function rowsFor(type: string, user: Awaited<ReturnType<typeof requireAuth>>) {
  if (type === "leads") {
    const leads = await prisma.lead.findMany({
      where: salesLeadScope(user),
      orderBy: { createdAt: "desc" },
      include: { assignedUser: true }
    });

    return leads.map((lead) => ({
      cliente: lead.fullName,
      telefono: lead.phone,
      correo: lead.email,
      tipo_evento: lead.eventType,
      invitados: lead.peopleCount,
      origen: lead.source,
      estado: lead.status,
      responsable: lead.assignedUser?.name ?? "",
      fecha_tentativa: lead.estimatedDate?.toISOString().slice(0, 10) ?? "",
      creado: lead.createdAt.toISOString().slice(0, 10)
    }));
  }

  if (type === "oportunidades") {
    const opportunities = await prisma.opportunity.findMany({
      where: salesOpportunityScope(user),
      orderBy: { updatedAt: "desc" },
      include: { lead: true, stage: true, assignedUser: true }
    });

    return opportunities.map((opportunity) => ({
      oportunidad: opportunity.title,
      cliente: opportunity.lead.fullName,
      tipo_evento: opportunity.lead.eventType,
      etapa: opportunity.stage.name,
      valor_estimado: Number(opportunity.estimatedValue),
      prioridad: opportunity.priority,
      responsable: opportunity.assignedUser?.name ?? "",
      codigo_operacion: opportunity.operationCode ?? "",
      estado_operativo: opportunity.operationalStatus ?? "",
      actualizado: opportunity.updatedAt.toISOString().slice(0, 10)
    }));
  }

  if (type === "cotizaciones") {
    const quotes = await prisma.quote.findMany({
    where: quoteScope(user),
    orderBy: { createdAt: "desc" },
    include: { opportunity: { include: { lead: true } } }
    });

    return quotes.map((quote) => ({
      numero: quote.quoteNumber,
      titulo: quote.title,
      cliente: quote.opportunity.lead.fullName,
      tipo_evento: quote.opportunity.lead.eventType,
      estado: quote.status,
      subtotal: Number(quote.subtotal),
      descuento: Number(quote.discount),
      total: Number(quote.total),
      costo_estimado: Number(quote.costSubtotal),
      utilidad: Number(quote.profit),
      margen: Number(quote.marginPercent).toFixed(2),
      valida_hasta: quote.validUntil.toISOString().slice(0, 10),
      enviada: quote.sentAt?.toISOString().slice(0, 10) ?? "",
      creada: quote.createdAt.toISOString().slice(0, 10)
    }));
  }

  if (type === "reservas") {
    const reservations = await prisma.reservation.findMany({
      where: reservationScope(user),
      orderBy: { reservationDate: "asc" },
      include: { space: true, opportunity: { include: { lead: true } } }
    });

    return reservations.map((reservation) => ({
      cliente: reservation.opportunity.lead.fullName,
      oportunidad: reservation.opportunity.title,
      tipo_evento: reservation.opportunity.lead.eventType,
      zona: reservation.space?.name ?? "",
      fecha: reservation.reservationDate.toISOString().slice(0, 10),
      inicio: reservation.startTime,
      fin: reservation.endTime,
      estado: reservation.status,
      notas: reservation.notes ?? ""
    }));
  }

  const activities = await prisma.activity.findMany({
    where: activityScope(user),
    orderBy: { activityDate: "asc" },
    include: { user: true, opportunity: { include: { lead: true } } }
  });

  return activities.map((activity) => ({
    titulo: activity.title,
    cliente: activity.opportunity.lead.fullName,
    oportunidad: activity.opportunity.title,
    responsable: activity.user.name,
    tipo: activity.type,
    estado: activity.status,
    fecha: activity.activityDate.toISOString(),
    descripcion: activity.description ?? ""
  }));
}

function toCsv(rows: Array<Record<string, string | number>>) {
  if (rows.length === 0) return "sin_datos\r\n";

  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(","),
    ...rows.map((row) => headers.map((header) => escapeCsv(row[header] ?? "")).join(","))
  ];

  return `\uFEFF${lines.join("\r\n")}`;
}

function escapeCsv(value: string | number) {
  const text = String(value);
  if (!/[",\r\n]/.test(text)) return text;
  return `"${text.replaceAll('"', '""')}"`;
}
