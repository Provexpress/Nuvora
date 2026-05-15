import { CreateServiceDialog, EditServiceDialog, ToggleServiceButton } from "@/components/crm/service-dialog";
import { StatusBadge } from "@/components/crm/status-badge";
import { AppShell } from "@/components/layout/app-shell";
import { ModuleHero } from "@/components/layout/module-hero";
import { PageTransition } from "@/components/layout/page-transition";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireModuleAccess } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { activeClientFilter } from "@/lib/scopes";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CatalogPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const category = params.category;
  const currentUser = await requireModuleAccess("catalogo");
  const clientFilter = activeClientFilter(currentUser);
  const [allServices, services] = await Promise.all([
    prisma.serviceItem.findMany({ where: clientFilter, select: { category: true } }),
    prisma.serviceItem.findMany({
      where: { ...clientFilter, ...(category ? { category } : {}) },
      orderBy: [{ category: "asc" }, { name: "asc" }]
    })
  ]);
  const canManage = currentUser?.role.name === "Administrador";
  const categories = [...new Set(allServices.map((item) => item.category))].filter(Boolean).sort();
  const activeServices = services.filter((service) => service.active).length;
  const averagePrice = services.length > 0 ? services.reduce((sum, service) => sum + Number(service.price), 0) / services.length : 0;

  return (
    <AppShell title="Catalogo de servicios" module="catalogo">
      <PageTransition>
        <ModuleHero
          eyebrow="Servicios y adicionales"
          title="Catalogo con precio de venta y costo operativo para cotizar con margen."
          description="Los servicios activos alimentan el cotizador y permiten construir propuestas consistentes con utilidad proyectada."
          metrics={[
            { label: "Servicios", value: String(services.length), helper: "Segun filtro" },
            { label: "Activos", value: String(activeServices), helper: "Disponibles" },
            { label: "Categorias", value: String(categories.length), helper: "Lineas" },
            { label: "Precio prom.", value: formatCurrency(averagePrice), helper: "Venta" }
          ]}
        />

        <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            <Button asChild variant={!category ? "default" : "outline"} size="sm"><a href="/catalogo">Todos</a></Button>
            {categories.map((cat) => (
              <Button asChild key={cat} variant={category === cat ? "default" : "outline"} size="sm">
                <a href={`/catalogo?category=${encodeURIComponent(cat)}`}>{cat}</a>
              </Button>
            ))}
          </div>
          {canManage && <CreateServiceDialog />}
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {services.map((service) => (
            <Card key={service.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-primary">{service.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{service.category}</p>
                </div>
                <StatusBadge value={service.active ? "Activo" : "Inactivo"} />
              </div>
              <p className="mt-4 text-xl font-semibold tracking-tight text-primary">{formatCurrency(Number(service.price))}</p>
              <p className="mt-1 text-sm text-muted-foreground">Costo: {formatCurrency(Number(service.cost))}</p>
              <p className="mt-2 min-h-10 text-sm text-muted-foreground">{service.description}</p>
              {canManage && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <EditServiceDialog service={service} />
                  <ToggleServiceButton id={service.id} active={service.active} />
                </div>
              )}
            </Card>
          ))}
        </div>
      </PageTransition>
    </AppShell>
  );
}
