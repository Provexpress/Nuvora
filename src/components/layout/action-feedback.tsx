"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";

export function ActionFeedback() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const ok = searchParams.get("ok");
  const error = searchParams.get("error");
  const [visible, setVisible] = useState(Boolean(ok || error));

  useEffect(() => {
    setVisible(Boolean(ok || error));
    if (!ok && !error) return;

    const timer = window.setTimeout(() => {
      setVisible(false);
      const next = new URLSearchParams(searchParams.toString());
      next.delete("ok");
      next.delete("error");
      router.replace(next.size ? `${pathname}?${next.toString()}` : pathname, { scroll: false });
    }, 3600);

    return () => window.clearTimeout(timer);
  }, [error, ok, pathname, router, searchParams]);

  if (!visible || (!ok && !error)) return null;

  const isError = Boolean(error);
  const message = error ?? ok;

  return (
    <div className="fixed right-4 top-4 z-[80] max-w-sm rounded-xl border bg-white p-4 shadow-estate">
      <div className="flex items-start gap-3">
        {isError ? <XCircle className="mt-0.5 h-5 w-5 text-rose-600" /> : <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />}
        <div>
          <p className="text-sm font-semibold text-primary">{isError ? "No se pudo completar" : "Accion completada"}</p>
          <p className="mt-1 text-sm text-muted-foreground">{message}</p>
        </div>
      </div>
    </div>
  );
}
