"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertRoles } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canUseClient, canUseCommercialRecord, isAdmin, isCommercial, isOperational } from "@/lib/scopes";
import { activitySchema, reservationSchema } from "@/lib/validations";

async function assertAgendaOpportunityAccess(user: Awaited<ReturnType<typeof assertRoles>>, opportunityId: string) {
  const opportunity = await prisma.opportunity.findUnique({
    where: { id: opportunityId },
    select: { operationCode: true, assignedUserId: true, lead: { select: { assignedUserId: true, clientId: true } } }
  });

  if (!opportunity) throw new Error("Oportunidad no encontrada.");
  if (!canUseClient(user, opportunity.lead.clientId)) throw new Error("Esta oportunidad no pertenece al cliente activo.");

  const commercialAccess = isCommercial(user) && (canUseCommercialRecord(user, opportunity.assignedUserId) || canUseCommercialRecord(user, opportunity.lead.assignedUserId));
  const operationalAccess = isOperational(user) && Boolean(opportunity.operationCode);

  if (!isAdmin(user) && !commercialAccess && !operationalAccess) {
    throw new Error("No tienes acceso a la agenda de esta oportunidad.");
  }
}

export async function createActivity(formData: FormData) {
  const user = await assertRoles(["Administrador", "Comercial", "Operativo"]);
  let target = "/agenda?ok=Actividad creada correctamente.";
  try {
    const data = activitySchema.parse(Object.fromEntries(formData));
    await assertAgendaOpportunityAccess(user, data.opportunityId);
    await prisma.activity.create({
      data: {
        ...data,
        description: data.description || null,
        activityDate: new Date(data.activityDate)
      }
    });
    revalidatePath("/agenda");
    revalidatePath("/dashboard");
  } catch (error) {
    target = `/agenda?error=${encodeURIComponent(error instanceof Error ? error.message : "No fue posible crear la actividad.")}`;
  }
  redirect(target);
}

export async function createReservation(formData: FormData) {
  const user = await assertRoles(["Administrador", "Comercial"]);
  let target = "/agenda?ok=Reserva creada correctamente.";
  try {
    const data = reservationSchema.parse(Object.fromEntries(formData));
    await assertAgendaOpportunityAccess(user, data.opportunityId);
    const overlap = await prisma.reservation.findFirst({
      where: {
        spaceId: data.spaceId,
        reservationDate: new Date(data.reservationDate),
        status: { in: ["Pendiente", "Confirmada"] },
        OR: [
          { startTime: { lt: data.endTime }, endTime: { gt: data.startTime } }
        ]
      },
      select: { id: true }
    });
    if (overlap) throw new Error("Ya existe una reserva activa en esa zona y horario.");
    if (data.status === "Confirmada") {
      const opportunity = await prisma.opportunity.findUnique({ where: { id: data.opportunityId }, include: { lead: true } });
      if (!opportunity) throw new Error("Oportunidad no encontrada.");
      const confirmedStage = await findOrCreateStage("Evento confirmado", 8, "#16a34a");
      const operationCode = opportunity.operationCode ?? (await nextOperationCode());
      await prisma.$transaction([
        prisma.reservation.create({
          data: {
            ...data,
            notes: data.notes || null,
            reservationDate: new Date(data.reservationDate)
          }
        }),
        prisma.opportunity.update({
          where: { id: data.opportunityId },
          data: {
            stageId: confirmedStage.id,
            operationCode,
            wonAt: opportunity.wonAt ?? new Date(),
            operationalStatus: opportunity.operationalStatus ?? "Pendiente de planeacion"
          }
        }),
        prisma.lead.update({ where: { id: opportunity.leadId }, data: { status: "En operacion" } })
      ]);
    } else {
      await prisma.reservation.create({
        data: {
          ...data,
          notes: data.notes || null,
          reservationDate: new Date(data.reservationDate)
        }
      });
    }
    revalidatePath("/agenda");
    revalidatePath("/dashboard");
    revalidatePath("/pipeline");
    revalidatePath("/financiero");
  } catch (error) {
    target = `/agenda?error=${encodeURIComponent(error instanceof Error ? error.message : "No fue posible crear la reserva.")}`;
  }
  redirect(target);
}

export async function updateReservationStatus(id: string, status: string, formData?: FormData) {
  await assertRoles(["Administrador", "Comercial", "Operativo"]);
  const returnTo = safeReturnTo(String(formData?.get("returnTo") ?? ""), "/agenda");
  let target = withFeedback(returnTo, "ok", `Reserva marcada como ${status}.`);
  try {
    const reservation = await prisma.reservation.findUnique({
      where: { id },
      include: { opportunity: { include: { lead: true } } }
    });
    if (!reservation) throw new Error("Reserva no encontrada.");

    if (status === "Confirmada") {
      const confirmedStage = await findOrCreateStage("Evento confirmado", 8, "#16a34a");
      const operationCode = reservation.opportunity.operationCode ?? (await nextOperationCode());
      await prisma.$transaction([
        prisma.reservation.update({ where: { id }, data: { status } }),
        prisma.opportunity.update({
          where: { id: reservation.opportunityId },
          data: {
            stageId: confirmedStage.id,
            operationCode,
            wonAt: reservation.opportunity.wonAt ?? new Date(),
            operationalStatus: reservation.opportunity.operationalStatus ?? "Pendiente de planeacion"
          }
        }),
        prisma.lead.update({ where: { id: reservation.opportunity.leadId }, data: { status: "En operacion" } })
      ]);
    } else {
      await prisma.reservation.update({ where: { id }, data: { status } });
    }
    revalidatePath("/agenda");
    revalidatePath("/operacion");
    revalidatePath("/alistamiento");
    revalidatePath("/pipeline");
    revalidatePath("/financiero");
  } catch (error) {
    target = withFeedback(returnTo, "error", error instanceof Error ? error.message : "No fue posible actualizar la reserva.");
  }
  redirect(target);
}

async function findOrCreateStage(name: string, order: number, color: string) {
  const current = await prisma.pipelineStage.findUnique({ where: { name } });
  if (current) return current;
  return prisma.pipelineStage.create({ data: { name, order, color } });
}

async function nextOperationCode() {
  const year = new Date().getFullYear();
  const prefix = `OP-${year}-`;
  const last = await prisma.opportunity.findFirst({
    where: { operationCode: { startsWith: prefix } },
    orderBy: { operationCode: "desc" },
    select: { operationCode: true }
  });
  const lastNumber = last?.operationCode?.match(/^OP-\d{4}-(\d+)$/)?.[1];
  const nextNumber = lastNumber ? Number(lastNumber) + 1 : 1;
  return `${prefix}${String(nextNumber).padStart(4, "0")}`;
}

export async function updateActivityStatus(id: string, status: string, formData?: FormData) {
  await assertRoles(["Administrador", "Comercial", "Operativo"]);
  const returnTo = safeReturnTo(String(formData?.get("returnTo") ?? ""), "/agenda");
  let target = withFeedback(returnTo, "ok", `Actividad marcada como ${status}.`);
  try {
    await prisma.activity.update({ where: { id }, data: { status } });
    revalidatePath("/agenda");
    revalidatePath("/dashboard");
    revalidatePath("/asignaciones");
    revalidatePath("/comercial");
  } catch (error) {
    target = withFeedback(returnTo, "error", error instanceof Error ? error.message : "No fue posible actualizar la actividad.");
  }
  redirect(target);
}

function safeReturnTo(value: string, fallback: string) {
  if (value.startsWith("/agenda")) return value;
  if (value.startsWith("/comercial")) return value;
  if (value.startsWith("/dashboard")) return value;
  return fallback;
}

function withFeedback(path: string, type: "ok" | "error", message: string) {
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}${type}=${encodeURIComponent(message)}`;
}
