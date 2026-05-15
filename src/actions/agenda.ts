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
    await prisma.reservation.create({
      data: {
        ...data,
        notes: data.notes || null,
        reservationDate: new Date(data.reservationDate)
      }
    });
    revalidatePath("/agenda");
    revalidatePath("/dashboard");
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
    await prisma.reservation.update({ where: { id }, data: { status } });
    revalidatePath("/agenda");
    revalidatePath("/operacion");
    revalidatePath("/alistamiento");
  } catch (error) {
    target = withFeedback(returnTo, "error", error instanceof Error ? error.message : "No fue posible actualizar la reserva.");
  }
  redirect(target);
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
