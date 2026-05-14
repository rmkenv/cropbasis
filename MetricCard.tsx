import { clsx } from "clsx";

interface Props {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}

export default function MetricCard({ label, value, sub, accent }: Props) {
  return (
    <div className="bg-surface border border-border rounded-md px-4 py-3 flex flex-col gap-0.5">
      <span className="text-[0.62rem] text-muted uppercase tracking-widest">{label}</span>
      <span className={clsx("text-2xl font-semibold leading-tight", accent ? "text-amber" : "text-amber")}>
        {value}
      </span>
      {sub && <span className="text-[0.68rem] text-muted">{sub}</span>}
    </div>
  );
}
