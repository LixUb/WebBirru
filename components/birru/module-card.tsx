"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { LucideIcon } from "lucide-react"

export type ModuleItem = {
  id: string
  category: "Zakat" | "Infak" | "Sedekah" | "Wakaf"
  title: string
  durationMin: number
  icon: LucideIcon
}

export function ModuleCard({
  item,
  onStart,
  className,
}: {
  item: ModuleItem
  onStart: (id: string) => void
  className?: string
}) {
  const Icon = item.icon

  const categoryStyles = {
    Zakat: "bg-gradient-to-br from-warning/10 to-warning/5 border-warning/30 hover:border-warning",
    Infak: "bg-gradient-to-br from-primary/10 to-primary/5 border-primary/30 hover:border-primary",
    Sedekah: "bg-gradient-to-br from-accent/10 to-accent/5 border-accent/30 hover:border-accent",
    Wakaf: "bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 border-emerald-500/30 hover:border-emerald-500",
  }

  const iconStyles = {
    Zakat: "bg-warning/20 text-warning-foreground",
    Infak: "bg-primary/20 text-primary",
    Sedekah: "bg-accent/20 text-accent-foreground",
    Wakaf: "bg-emerald-500/20 text-emerald-700",
  }

  return (
    <Card
      className={cn(
        "w-full min-w-[240px] border-2 transition-all hover:shadow-md",
        categoryStyles[item.category],
        className,
      )}
    >
      <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-3">
        <div className={cn("grid h-10 w-10 place-items-center rounded-xl shadow-sm", iconStyles[item.category])}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <CardTitle className="text-base leading-tight font-bold">{item.title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-0 space-y-3">
        <p className="text-xs text-muted-foreground">⏱️ Perkiraan waktu: {item.durationMin} menit</p>
        <Button onClick={() => onStart(item.id)} className="w-full rounded-xl font-semibold shadow-sm">
          Mulai Belajar
        </Button>
      </CardContent>
    </Card>
  )
}
