type ModuleHeroMetric = {
  label: string;
  value: string;
  helper?: string;
};

type ModuleHeroProps = {
  eyebrow: string;
  title: string;
  description: string;
  metrics?: ModuleHeroMetric[];
  tone?: "dark" | "light";
};

export function ModuleHero({ eyebrow, title, description, metrics, tone = "light" }: ModuleHeroProps) {
  const dark = tone === "dark";

  return (
    <section
      className={
        dark
          ? "mb-6 overflow-hidden rounded-2xl bg-primary p-6 text-white shadow-estate"
          : "mb-6 overflow-hidden rounded-2xl border border-[#c3c8c1]/80 bg-[linear-gradient(135deg,rgba(255,255,255,0.94),rgba(245,243,241,0.78))] p-6 shadow-estate backdrop-blur-sm"
      }
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-4xl">
          <div className={dark ? "mb-4 h-1 w-16 rounded-full bg-[#fed488]" : "mb-4 h-1 w-16 rounded-full bg-[#775a19]/70"} />
          <p className={dark ? "text-xs font-bold uppercase tracking-[0.18em] text-[#fed488]" : "text-xs font-bold uppercase tracking-[0.18em] text-[#775a19]"}>
            {eyebrow}
          </p>
          <h2 className={dark ? "mt-2 max-w-4xl text-3xl font-semibold leading-tight tracking-tight text-white lg:text-4xl" : "mt-2 max-w-4xl text-3xl font-semibold leading-tight tracking-tight text-primary lg:text-4xl"}>
            {title}
          </h2>
          <p className={dark ? "mt-3 max-w-3xl text-sm leading-6 text-white/75" : "mt-3 max-w-3xl text-sm leading-6 text-muted-foreground"}>{description}</p>
        </div>
        {metrics && metrics.length > 0 && (
          <div className="grid min-w-[340px] grid-cols-2 gap-3">
            {metrics.map((metric) => (
              <div
                key={metric.label}
                className={dark ? "rounded-xl border border-white/15 bg-white/10 p-4" : "rounded-xl border border-[#c3c8c1]/80 bg-white/80 p-4 shadow-sm"}
              >
                <p className={dark ? "text-xs font-semibold text-white/70" : "text-xs font-semibold text-muted-foreground"}>{metric.label}</p>
                <p className={dark ? "mt-1 text-2xl font-bold text-white" : "mt-1 text-2xl font-bold text-primary"}>{metric.value}</p>
                {metric.helper && <p className={dark ? "mt-1 text-xs text-white/60" : "mt-1 text-xs text-muted-foreground"}>{metric.helper}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
