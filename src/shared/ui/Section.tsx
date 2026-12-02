import type { ReactNode } from "react";
import { cn } from "@/shared/ui/cn";

export function Section({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("py-10", className)}>
      <h2 className="font-serif text-2xl text-foreground sm:text-3xl">{title}</h2>
      {description ? <p className="mt-2 max-w-2xl text-muted">{description}</p> : null}
      <div className="mt-6">{children}</div>
    </section>
  );
}
