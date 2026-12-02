import { CopyButton } from "@/shared/ui/CopyButton";

export function CodeBlock({ label, command }: { label?: string; command: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface">
      {label ? (
        <p className="border-b border-border px-4 py-2 text-sm text-muted">{label}</p>
      ) : null}
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <code className="min-w-0 flex-1 overflow-x-auto whitespace-pre font-mono text-sm text-foreground">
          {command}
        </code>
        <CopyButton value={command} />
      </div>
    </div>
  );
}
