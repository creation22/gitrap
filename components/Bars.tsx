type Row = { label: string; value: number; display?: string; tone?: "hot" | "dim" | "cool" };

export default function Bars({ rows, max }: { rows: Row[]; max?: number }) {
  const top = max ?? Math.max(...rows.map((r) => r.value), 1);
  return (
    <div>
      {rows.map((r) => (
        <div className="row" key={r.label}>
          <span className="l" title={r.label}>
            {r.label}
          </span>
          <span className="b">
            <i
              className={r.tone === "dim" ? "d" : r.tone === "cool" ? "c" : undefined}
              style={{ width: `${Math.max((r.value / top) * 100, r.value > 0 ? 1.5 : 0)}%` }}
            />
          </span>
          <span className="v">{r.display ?? r.value.toLocaleString("en-US")}</span>
        </div>
      ))}
    </div>
  );
}
