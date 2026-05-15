"use client";

import { motion } from "framer-motion";
import { CalendarCheck, FileText, ListTodo, TrendingUp, Users, WalletCards } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";

const icons = {
  users: Users,
  trending: TrendingUp,
  file: FileText,
  calendar: CalendarCheck,
  wallet: WalletCards,
  todo: ListTodo
};

type StatIcon = keyof typeof icons;

export function StatCard({ title, value, helper, icon, index = 0, href }: { title: string; value: string; helper: string; icon: StatIcon; index?: number; href?: string }) {
  const Icon = icons[icon];
  const content = (
    <Card className="group overflow-hidden p-5">
      <div className="mb-4 h-1 w-12 rounded-full bg-[#775a19]/70 transition group-hover:w-20" />
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-muted-foreground">{title}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-primary">{value}</p>
          <p className="mt-1 text-xs text-muted-foreground">{helper}</p>
        </div>
        <div className="rounded-xl border border-[#fed488]/70 bg-[#fff6df] p-3 text-[#775a19]">
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </Card>
  );

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -3 }} transition={{ delay: index * 0.05 }}>
      {href ? <Link href={href} className="block">{content}</Link> : content}
    </motion.div>
  );
}
