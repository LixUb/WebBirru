"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, Book, Calculator, HandHeart, Landmark } from "lucide-react"
import { cn } from "@/lib/utils"

const links = [
  { href: "/", label: "Home", icon: Home, tone: "primary" },
  { href: "/edukasi", label: "Edukasi", icon: Book, tone: "accent" },
  { href: "/zakat", label: "Zakat", icon: Calculator, tone: "warning" },
  { href: "/infak", label: "Infak", icon: HandHeart, tone: "primary" },
  { href: "/wakaf", label: "Wakaf", icon: Landmark, tone: "accent" },
]

export default function TopNav() {
  const pathname = usePathname()
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname?.startsWith(href))
  const currentLabel = links.find((l) => isActive(l.href))?.label ?? "Home"

  return (
    <header
      className="
        sticky top-0 z-30 w-full border-b bg-background/80 shadow-md backdrop-blur supports-[backdrop-filter]:bg-background/65
      "
      aria-label="Bar navigasi utama"
    >
      <div className="h-0.5 w-full bg-gradient-to-r from-primary/40 via-accent/40 to-warning/40" />
      <div className="mx-auto max-w-screen-sm px-4 py-2">
        <div className="flex h-20 items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2" aria-label="Beranda">
            {/* brand: logo + wordmark + small current page name */}
            <div className="flex items-center gap-2">
              <img
                src="/images/birru-logo.png"
                alt="Logo Birru"
                className="h-12 w-12 rounded-lg ring-1 ring-primary/20 shadow-sm"
                crossOrigin="anonymous"
              />
              <div className="leading-tight">
                <div className="text-xl font-semibold tracking-wide text-primary">BIRRU</div>
                <div className="text-[10px] leading-none text-muted-foreground">
                  {/* shows current active label */}
                  {currentLabel}
                </div>
              </div>
            </div>
          </Link>

          <nav
            className="flex items-center gap-1 rounded-2xl bg-card/70 p-1 ring-1 ring-border shadow-sm"
            aria-label="Navigasi utama"
          >
            {links.map(({ href, label, icon: Icon, tone }) => {
              const active = isActive(href)
              const toneRing =
                tone === "primary" ? "ring-primary/40" : tone === "warning" ? "ring-warning/40" : "ring-accent/40"
              const toneBg =
                tone === "primary"
                  ? "bg-primary/15 text-primary"
                  : tone === "warning"
                    ? "bg-warning/15 text-warning-foreground"
                    : "bg-accent/15 text-accent-foreground"

              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "group flex w-16 flex-col items-center justify-center rounded-xl px-2 py-1.5 transition-all",
                    active ? "bg-background/70" : "hover:bg-accent/40",
                  )}
                  aria-label={label}
                >
                  <span
                    className={cn(
                      "mb-1 inline-flex h-9 w-9 items-center justify-center rounded-full ring-1 shadow-sm transition-all",
                      toneBg,
                      toneRing,
                      active && "scale-[1.06] shadow-md",
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span
                    className={cn(
                      "text-[10px] font-medium leading-none",
                      active ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {label}
                  </span>
                </Link>
              )
            })}
          </nav>

          <Link href="/akun" aria-label="Akun pengguna" className="shrink-0">
            <div className="size-12 overflow-hidden rounded-full ring-2 ring-primary/30 shadow-md">
              <img
                src="/diverse-profile-avatars.png"
                alt="Foto profil pengguna"
                className="size-full object-cover"
                crossOrigin="anonymous"
              />
            </div>
          </Link>
        </div>
      </div>
    </header>
  )
}
