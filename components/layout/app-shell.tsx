"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { appTabs } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function AppShell({
  title,
  description,
  children
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-grid bg-[size:54px_54px]">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-6 rounded-[28px] border bg-surface/90 px-6 py-8 shadow-panel backdrop-blur">
          <div className="space-y-3">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.28em] text-primary">
              Nest Z Rebuild
            </p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
            <p className="max-w-3xl text-sm leading-6 text-muted-foreground sm:text-base">{description}</p>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
          <aside className="rounded-[28px] border bg-card/90 p-4 shadow-panel">
            <nav className="space-y-2">
              {appTabs.map((tab) => (
                <Link
                  key={tab.href}
                  className={cn(
                    "block rounded-2xl px-4 py-3 text-sm font-medium transition hover:bg-muted",
                    pathname === tab.href ? "bg-primary text-primary-foreground hover:bg-primary/90" : "bg-background/80"
                  )}
                  href={tab.href}
                >
                  {tab.label}
                </Link>
              ))}
            </nav>
          </aside>

          <main>{children}</main>
        </div>
      </div>
    </div>
  );
}
