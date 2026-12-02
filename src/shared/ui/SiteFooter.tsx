import type { ReactNode } from "react";

export function SiteFooter({ children }: { children: ReactNode }) {
  return (
    <footer className="bg-footer">
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-6 py-6 text-sm text-footer-muted">
        {children}
      </div>
    </footer>
  );
}
