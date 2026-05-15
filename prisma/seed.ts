import { Prisma, PrismaClient } from "@prisma/client";
import { addDays, addHours, setHours, setMinutes } from "date-fns";
import { buildCateringRequirement, isCateringQuoteItem } from "../src/lib/catering";
import { defaultEventTimeline, suggestedSupplier } from "../src/lib/event-plan";
import { hashPassword } from "../src/lib/password";

const prisma = new PrismaClient();
const money = (value: number) => new Prisma.Decimal(value);

async function main() {
  await prisma.auditLog.deleteMany();
  await prisma.note.deleteMany();
  await prisma.purchaseTask.deleteMany();
  await prisma.eventScheduleItem.deleteMany();
  await prisma.cateringRequirement.deleteMany();
  await prisma.quoteItem.deleteMany();
  await prisma.quote.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.opportunity.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.serviceItem.deleteMany();
  await prisma.space.deleteMany();
  await prisma.user.deleteMany();
  await prisma.client.deleteMany();
  await prisma.role.deleteMany();
  await prisma.pipelineStage.deleteMany();

  const [adminRole, salesRole, opsRole] = await Promise.all(
    ["Administrador", "Comercial", "Operativo"].map((name) => prisma.role.create({ data: { name } }))
  );

  const hacienda = await prisma.client.create({
    data: {
      name: "Hacienda La Julieta",
      slug: "hacienda-la-julieta",
      description: "CRM operativo para eventos sociales, empresariales y campestres."
    }
  });

  const [admin, sales, ops] = await Promise.all([
    prisma.user.create({ data: { name: "Admin Provexpress", email: "admin@provexpress.co", password: hashPassword("demo"), roleId: adminRole.id } }),
    prisma.user.create({ data: { name: "Comercial Hacienda", email: "comercial@haciendalajulieta.co", password: hashPassword("demo"), roleId: salesRole.id, clientId: hacienda.id } }),
    prisma.user.create({ data: { name: "Operativo Hacienda", email: "operativo@haciendalajulieta.co", password: hashPassword("demo"), roleId: opsRole.id, clientId: hacienda.id } })
  ]);

  const stages = await Promise.all(
    [
      ["Nuevo lead", 1, "#64748b"],
      ["Contactado", 2, "#2563eb"],
      ["Visita agendada", 3, "#7c3aed"],
      ["Cotizacion pendiente", 4, "#f59e0b"],
      ["Cotizacion enviada", 5, "#db2777"],
      ["Negociacion", 6, "#ea580c"],
      ["Reserva tentativa", 7, "#d97706"],
      ["Evento confirmado", 8, "#16a34a"],
      ["Perdido", 9, "#dc2626"]
    ].map(([name, order, color]) => prisma.pipelineStage.create({ data: { name: String(name), order: Number(order), color: String(color) } }))
  );

  const services = await prisma.$transaction([
    prisma.serviceItem.create({ data: { clientId: hacienda.id, name: "Alquiler de espacio", category: "Espacios", description: "Uso del espacio seleccionado por jornada", price: money(4200000), cost: money(1450000), active: true } }),
    prisma.serviceItem.create({ data: { clientId: hacienda.id, name: "Decoracion base", category: "Decoracion", description: "Ambientacion base con centros y mesa principal", price: money(1800000), cost: money(950000), active: true } }),
    prisma.serviceItem.create({ data: { clientId: hacienda.id, name: "Flores", category: "Decoracion", description: "Arreglos florales naturales", price: money(1250000), cost: money(720000), active: true } }),
    prisma.serviceItem.create({ data: { clientId: hacienda.id, name: "Sonido", category: "Produccion", description: "Sistema de sonido profesional con tecnico", price: money(1600000), cost: money(900000), active: true } }),
    prisma.serviceItem.create({ data: { clientId: hacienda.id, name: "Alimentacion", category: "Catering", description: "Menu por persona para eventos sociales", price: money(95000), cost: money(56000), active: true } }),
    prisma.serviceItem.create({ data: { clientId: hacienda.id, name: "Mobiliario", category: "Logistica", description: "Mesas, sillas y manteleria", price: money(22000), cost: money(13000), active: true } }),
    prisma.serviceItem.create({ data: { clientId: hacienda.id, name: "Fotografia", category: "Produccion", description: "Cobertura fotografica del evento", price: money(2100000), cost: money(1250000), active: true } }),
    prisma.serviceItem.create({ data: { clientId: hacienda.id, name: "Personal de apoyo", category: "Logistica", description: "Auxiliares y coordinacion en sitio", price: money(380000), cost: money(230000), active: true } }),
    prisma.serviceItem.create({ data: { clientId: hacienda.id, name: "Estacion de bebidas", category: "Catering", description: "Barra de bebidas sin alcohol", price: money(1350000), cost: money(780000), active: true } }),
    prisma.serviceItem.create({ data: { clientId: hacienda.id, name: "Montaje especial", category: "Logistica", description: "Montaje personalizado segun concepto", price: money(2700000), cost: money(1550000), active: true } })
  ]);

  const spaces = await prisma.$transaction([
    prisma.space.create({ data: { clientId: hacienda.id, name: "Salon principal", capacity: 220, description: "Salon cubierto para eventos sociales y empresariales", active: true } }),
    prisma.space.create({ data: { clientId: hacienda.id, name: "Zona campestre", capacity: 300, description: "Area abierta para experiencias campestres", active: true } }),
    prisma.space.create({ data: { clientId: hacienda.id, name: "Terraza", capacity: 120, description: "Terraza con vista al jardin", active: true } }),
    prisma.space.create({ data: { clientId: hacienda.id, name: "Jardin exterior", capacity: 180, description: "Jardin para ceremonias y recepciones", active: true } }),
    prisma.space.create({ data: { clientId: hacienda.id, name: "Zona privada", capacity: 60, description: "Espacio intimo para celebraciones privadas", active: true } })
  ]);

  const leadInputs = [
    { fullName: "Mariana Rojas", phone: "3004567890", email: "mariana.rojas@email.com", source: "Instagram", eventType: "Boda", peopleCount: 160, status: "Activo", stage: 4, value: 28500000, priority: "Alta", title: "Boda Mariana y Andres" },
    { fullName: "Camilo Torres", phone: "3108842211", email: "camilo.torres@andina.com", source: "Referido", eventType: "Evento empresarial", peopleCount: 90, status: "Activo", stage: 5, value: 18500000, priority: "Media", title: "Encuentro comercial Andina" },
    { fullName: "Laura Mendez", phone: "3156678120", email: "laura.mendez@email.com", source: "Web", eventType: "Cumpleanos", peopleCount: 55, status: "Activo", stage: 2, value: 9200000, priority: "Media", title: "Cumpleanos Laura 40" },
    { fullName: "Santiago Bernal", phone: "3015548820", email: "santiago.bernal@email.com", source: "Llamada", eventType: "Celebracion privada", peopleCount: 35, status: "Nuevo", stage: 1, value: 6500000, priority: "Baja", title: "Cena familiar Bernal" },
    { fullName: "Natalia Cardenas", phone: "3208877712", email: "natalia.cardenas@verde.co", source: "Instagram", eventType: "Evento campestre", peopleCount: 130, status: "Activo", stage: 7, value: 22400000, priority: "Alta", title: "Dia campestre Verde SAS" },
    { fullName: "Felipe Ospina", phone: "3124445599", email: "felipe.ospina@email.com", source: "Feria", eventType: "Boda", peopleCount: 210, status: "Activo", stage: 8, value: 36200000, priority: "Alta", title: "Boda Felipe y Ana" }
  ];

  for (const [index, input] of leadInputs.entries()) {
    const lead = await prisma.lead.create({
      data: {
        clientId: hacienda.id,
        fullName: input.fullName,
        phone: input.phone,
        email: input.email,
        source: input.source,
        eventType: input.eventType,
        estimatedDate: addDays(new Date(), 25 + index * 12),
        peopleCount: input.peopleCount,
        status: input.stage >= 3 ? "Convertido" : input.status,
        notes: "Lead creado para operacion comercial de Hacienda La Julieta.",
        assignedUserId: sales.id
      }
    });

    const opportunity = await prisma.opportunity.create({
      data: {
        leadId: lead.id,
        title: input.title,
        stageId: stages[input.stage - 1].id,
        estimatedValue: money(input.value),
        priority: input.priority,
        expectedCloseDate: addDays(new Date(), 7 + index * 4),
        notes: "Oportunidad con seguimiento activo.",
        assignedUserId: index % 2 === 0 ? sales.id : admin.id
      }
    });

    await prisma.activity.create({
      data: {
        opportunityId: opportunity.id,
        userId: sales.id,
        title: index % 2 === 0 ? "Llamada de seguimiento" : "Enviar propuesta ajustada",
        description: "Actividad pendiente para avanzar el evento.",
        activityDate: addHours(new Date(), 8 + index * 6),
        type: index % 2 === 0 ? "Llamada" : "Correo",
        status: index < 4 ? "Pendiente" : "Finalizada"
      }
    });

    if (index === 1 || index === 4 || index === 5) {
      await prisma.reservation.create({
        data: {
          opportunityId: opportunity.id,
          spaceId: spaces[index % spaces.length].id,
          reservationDate: setMinutes(setHours(addDays(new Date(), 20 + index * 9), 15), 0),
          startTime: "15:00",
          endTime: "23:00",
          status: index === 5 ? "Confirmada" : "Pendiente",
          notes: "Bloqueo tentativo sujeto a aceptacion de cotizacion."
        }
      });
    }

    if (index === 0 || index === 1 || index === 4 || index === 5) {
      const selected = input.eventType === "Boda"
        ? [services[0], services[1], services[2], services[3], services[4], services[6]]
        : [services[0], services[3], services[4], services[5], services[7]];
      const subtotal = selected.reduce((sum, item) => sum + Number(item.price) * (item.category === "Catering" || item.name === "Mobiliario" ? input.peopleCount : 1), 0);
      const costSubtotal = selected.reduce((sum, item) => sum + Number(item.cost) * (item.category === "Catering" || item.name === "Mobiliario" ? input.peopleCount : 1), 0);
      const discount = index === 5 ? 800000 : 0;
      const total = subtotal - discount;
      const profit = total - costSubtotal;
      const quote = await prisma.quote.create({
        data: {
          opportunityId: opportunity.id,
          quoteNumber: `HJ-${String(index + 1).padStart(4, "0")}`,
          title: `Cotizacion ${input.eventType}`,
          status: index === 5 ? "Aceptada" : index === 4 ? "Enviada" : "Borrador",
          subtotal: money(subtotal),
          costSubtotal: money(costSubtotal),
          discount: money(discount),
          total: money(total),
          profit: money(profit),
          marginPercent: money(total > 0 ? (profit / total) * 100 : 0),
          validUntil: addDays(new Date(), 15),
          sentAt: index === 4 || index === 5 ? addDays(new Date(), -1) : null,
          notes: "Cotizacion generada desde plantilla sugerida."
        }
      });

      await prisma.quoteItem.createMany({
        data: selected.map((item) => {
          const quantity = item.category === "Catering" || item.name === "Mobiliario" ? input.peopleCount : 1;
          return {
            quoteId: quote.id,
            serviceItemId: item.id,
            description: item.name,
            quantity,
            unitPrice: item.price,
            unitCost: item.cost,
            total: money(Number(item.price) * quantity),
            totalCost: money(Number(item.cost) * quantity)
          };
        })
      });

      if (index === 5) {
        await prisma.opportunity.update({
          where: { id: opportunity.id },
          data: {
            operationCode: "OP-2026-0001",
            operationalStatus: "Alistamiento en curso",
            wonAt: new Date(),
            assignedUserId: ops.id
          }
        });
        await prisma.lead.update({ where: { id: lead.id }, data: { status: "En operacion" } });
      }
    }
  }

  await prisma.activity.create({
    data: {
      opportunityId: (await prisma.opportunity.findFirstOrThrow({ where: { lead: { clientId: hacienda.id } } })).id,
      userId: ops.id,
      title: "Validar disponibilidad operativa",
      description: "Confirmar equipo y montaje sugerido.",
      activityDate: addDays(new Date(), 2),
      type: "Tarea",
      status: "Pendiente"
    }
  });

  const acceptedQuotes = await prisma.quote.findMany({
    where: { status: "Aceptada" },
    include: {
      items: { include: { serviceItem: true } },
      opportunity: {
        include: {
          reservations: { orderBy: { reservationDate: "asc" }, take: 1 },
          purchaseTasks: true,
          scheduleItems: true
        }
      }
    }
  });

  for (const quote of acceptedQuotes) {
    const reservation = quote.opportunity.reservations[0];
    const foodItems = quote.items.filter(isCateringQuoteItem);

    if (foodItems.length > 0) {
      await prisma.cateringRequirement.createMany({
        data: foodItems.map((item) => ({
          opportunityId: quote.opportunityId,
          ...buildCateringRequirement(item, reservation?.startTime)
        }))
      });
    }

    if (quote.opportunity.purchaseTasks.length === 0) {
      await prisma.purchaseTask.createMany({
        data: quote.items.map((item) => ({
          opportunityId: quote.opportunityId,
          quoteItemId: item.id,
          description: item.description,
          category: item.serviceItem?.category ?? "Servicio",
          quantity: item.quantity,
          estimatedCost: item.totalCost,
          supplier: suggestedSupplier(item.serviceItem?.category ?? item.description),
          status: "Pendiente",
          dueDate: reservation?.reservationDate ? addDays(reservation.reservationDate, -5) : quote.validUntil,
          notes: `Compra o contratacion derivada de ${quote.quoteNumber}.`
        }))
      });
    }

    if (quote.opportunity.scheduleItems.length === 0) {
      const scheduleDate = reservation?.reservationDate ?? quote.validUntil;
      await prisma.eventScheduleItem.createMany({
        data: defaultEventTimeline.map((item, index) => ({
          opportunityId: quote.opportunityId,
          scheduleDate,
          title: item.title,
          description: "Bloque sugerido para coordinar la ejecucion del evento ganado.",
          startTime: index === 3 && reservation ? reservation.startTime : item.startTime,
          endTime: index === 6 && reservation ? reservation.endTime : item.endTime,
          type: item.type,
          owner: item.owner,
          status: "Pendiente",
          order: index + 1
        }))
      });
    }
  }
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
