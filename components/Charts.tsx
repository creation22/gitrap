// Pure SVG chart primitives. No client JS, no chart library: every one of
// these renders on the server and ships as markup.

const BLUE = "#0355fd";
const SCALE = ["#ebebee", "#dce6ff", "#b9cdff", "#7ba3ff", "#2f6cfd", "#0140c2"];

/* ------------------------------------------------------- 52 week heatmap */

export function Heat({
  counts,
  firstDate,
  peaks = [],
}: {
  counts: number[];
  firstDate: string;
  peaks?: number[];
}) {
  const cell = 11;
  const gap = 2.6;
  const step = cell + gap;

  // Pad the front so the grid starts on a Sunday, like github's own graph.
  const offset = firstDate ? new Date(firstDate + "T00:00:00Z").getUTCDay() : 0;
  const cells = [...new Array(offset).fill(-1), ...counts];
  const weeks = Math.ceil(cells.length / 7);

  const max = Math.max(...counts, 1);
  const band = (n: number) => {
    if (n <= 0) return SCALE[0];
    const r = n / max;
    if (r > 0.75) return SCALE[5];
    if (r > 0.5) return SCALE[4];
    if (r > 0.28) return SCALE[3];
    if (r > 0.12) return SCALE[2];
    return SCALE[1];
  };

  const w = weeks * step;
  const h = 7 * step + 16;
  const peakSet = new Set(peaks.map((i) => i + offset));

  const months: { x: number; label: string }[] = [];
  if (firstDate) {
    const start = new Date(firstDate + "T00:00:00Z");
    let last = -1;
    for (let i = 0; i < counts.length; i++) {
      const d = new Date(start.getTime() + i * 86400000);
      const m = d.getUTCMonth();
      if (m !== last && d.getUTCDate() <= 7) {
        months.push({
          x: Math.floor((i + offset) / 7) * step,
          label: d.toLocaleString("en", { month: "short", timeZone: "UTC" }).toLowerCase(),
        });
        last = m;
      }
    }
  }

  return (
    <svg className="heat" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="contributions for every day of the year">
      {months.map((m) => (
        <text key={m.label + m.x} x={m.x} y={9} className="heat-m">
          {m.label}
        </text>
      ))}
      <g transform="translate(0,16)">
        {cells.map((n, i) =>
          n < 0 ? null : (
            <rect
              key={i}
              x={Math.floor(i / 7) * step}
              y={(i % 7) * step}
              width={cell}
              height={cell}
              rx={2.5}
              fill={band(n)}
            />
          ),
        )}
        {[...peakSet].map((i) => (
          <rect
            key={"p" + i}
            x={Math.floor(i / 7) * step - 1.6}
            y={(i % 7) * step - 1.6}
            width={cell + 3.2}
            height={cell + 3.2}
            rx={4}
            fill="none"
            stroke="#0a0a0a"
            strokeWidth={1.6}
          />
        ))}
      </g>
    </svg>
  );
}

export function HeatKey({ max }: { max: number }) {
  return (
    <div className="heatkey">
      <span>0</span>
      {SCALE.map((c) => (
        <i key={c} style={{ background: c }} />
      ))}
      <span>{max}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ donut */

export type Slice = { label: string; value: number };

export function Donut({ slices, size = 188, hole = 0.62 }: { slices: Slice[]; size?: number; hole?: number }) {
  const total = slices.reduce((t, s) => t + s.value, 0) || 1;
  const r = size / 2;
  const ir = r * hole;
  let angle = -Math.PI / 2;

  const arc = (frac: number) => {
    const sweep = frac * Math.PI * 2;
    const end = angle + sweep;
    const p = (rad: number, a: number) => `${r + rad * Math.cos(a)} ${r + rad * Math.sin(a)}`;
    const big = sweep > Math.PI ? 1 : 0;
    const d = `M ${p(r, angle)} A ${r} ${r} 0 ${big} 1 ${p(r, end)} L ${p(ir, end)} A ${ir} ${ir} 0 ${big} 0 ${p(ir, angle)} Z`;
    angle = end;
    return d;
  };

  const shades = ["#0355fd", "#3d78fd", "#6e99fe", "#9bb8fe", "#c2d3fe", "#d8e2fe", "#e6ecfe", "#eef2ff"];

  return (
    <svg className="donut" viewBox={`0 0 ${size} ${size}`} role="img" aria-label="share of work by domain">
      {slices.map((s, i) => (
        <path key={s.label} d={arc(s.value / total)} fill={shades[Math.min(i, shades.length - 1)]} />
      ))}
      <text x={r} y={r - 4} className="donut-n">
        {Math.round(((slices[0]?.value ?? 0) / total) * 100)}%
      </text>
      <text x={r} y={r + 15} className="donut-l">
        {slices[0]?.label.split(" ")[0] ?? ""}
      </text>
    </svg>
  );
}

export function Legend({ slices }: { slices: Slice[] }) {
  const total = slices.reduce((t, s) => t + s.value, 0) || 1;
  const shades = ["#0355fd", "#3d78fd", "#6e99fe", "#9bb8fe", "#c2d3fe", "#d8e2fe", "#e6ecfe", "#eef2ff"];
  return (
    <ul className="legend">
      {slices.map((s, i) => (
        <li key={s.label}>
          <i style={{ background: shades[Math.min(i, shades.length - 1)] }} />
          <span>{s.label}</span>
          <b>{Math.round((s.value / total) * 100)}%</b>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------ pictograph */

/** One dot per `per` units, wrapped into rows. Shows volume you can count. */
export function Picto({
  groups,
  per,
  cols = 26,
}: {
  groups: { label: string; count: number; shade?: string }[];
  per: number;
  cols?: number;
}) {
  const dots: string[] = [];
  const shades = ["#0355fd", "#6e99fe", "#b9cdff", "#dde5fe"];
  groups.forEach((g, i) => {
    const n = Math.round(g.count / per);
    for (let k = 0; k < n; k++) dots.push(g.shade ?? shades[Math.min(i, shades.length - 1)]);
  });
  const d = 9;
  const gap = 4.4;
  const step = d + gap;
  const rows = Math.max(1, Math.ceil(dots.length / cols));

  return (
    <div className="picto">
      <svg viewBox={`0 0 ${cols * step} ${rows * step}`} role="img" aria-label="one dot per unit of work">
        {dots.slice(0, cols * 12).map((c, i) => (
          <circle key={i} cx={(i % cols) * step + d / 2} cy={Math.floor(i / cols) * step + d / 2} r={d / 2} fill={c} />
        ))}
      </svg>
      <ul className="legend tight">
        {groups.map((g, i) => (
          <li key={g.label}>
            <i style={{ background: g.shade ?? shades[Math.min(i, shades.length - 1)] }} />
            <span>{g.label}</span>
            <b>{g.count}</b>
          </li>
        ))}
      </ul>
      <em className="pnote">1 dot = {per}</em>
    </div>
  );
}

/* ------------------------------------------------------------------- bars */

export function HBar({
  rows,
  unit = "%",
  scale = "zero",
}: {
  rows: { label: string; value: number }[];
  unit?: string;
  /** zero: bars start at nothing. relative: the spread fills the track. */
  scale?: "zero" | "relative";
}) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  const min = Math.min(...rows.map((r) => r.value));
  const width = (v: number) =>
    scale === "relative" ? 14 + ((v - min) / Math.max(max - min, 1)) * 86 : (v / max) * 100;

  return (
    <ul className="hbar">
      {rows.map((r) => (
        <li key={r.label}>
          <span title={r.label}>{r.label}</span>
          <div>
            <i style={{ width: `${width(r.value)}%` }} />
          </div>
          <b>
            {r.value}
            {unit}
          </b>
        </li>
      ))}
    </ul>
  );
}

/* -------------------------------------------------------------- fit rings */

export function Ring({ value, size = 46 }: { value: number; size?: number }) {
  const r = size / 2 - 4;
  const c = 2 * Math.PI * r;
  return (
    <svg className="ring" viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e7e7ea" strokeWidth={4} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={BLUE}
        strokeWidth={4}
        strokeDasharray={`${(value / 100) * c} ${c}`}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x={size / 2} y={size / 2 + 3.5} className="ring-n">
        {value}
      </text>
    </svg>
  );
}

/* ------------------------------------------------------------ odds column */

/** Stacked column: the 2027 bets as one bar you can read at a glance. */
export function Stack({ parts }: { parts: { label: string; value: number }[] }) {
  const shades = ["#0355fd", "#3d78fd", "#6e99fe", "#9bb8fe", "#c2d3fe", "#dde5fe", "#eef2ff"];
  return (
    <div className="stack">
      <div className="stackbar">
        {parts.map((p, i) => (
          <i
            key={p.label}
            style={{ height: `${p.value}%`, background: shades[Math.min(i, shades.length - 1)] }}
            title={`${p.label} ${p.value}%`}
          />
        ))}
      </div>
      <ul className="legend">
        {parts.map((p, i) => (
          <li key={p.label}>
            <i style={{ background: shades[Math.min(i, shades.length - 1)] }} />
            <span>{p.label}</span>
            <b>{p.value}%</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ----------------------------------------------------------- weekday dial */

/** Seven spokes, longest is the day you work most. A diagram, not a table. */
export function Dial({ days }: { days: { name: string; count: number }[] }) {
  const size = 180;
  const cx = size / 2;
  const cy = size / 2;
  const max = Math.max(...days.map((d) => d.count), 1);
  const rMax = size / 2 - 22;

  const pts = days.map((d, i) => {
    const a = (i / days.length) * Math.PI * 2 - Math.PI / 2;
    const rad = 14 + (d.count / max) * (rMax - 14);
    return { x: cx + rad * Math.cos(a), y: cy + rad * Math.sin(a), a, d, rad };
  });

  return (
    <svg className="dial" viewBox={`0 0 ${size} ${size}`} role="img" aria-label="contributions by weekday">
      {[0.33, 0.66, 1].map((f) => (
        <circle key={f} cx={cx} cy={cy} r={14 + f * (rMax - 14)} fill="none" stroke="#ebebee" strokeWidth={1} />
      ))}
      <polygon points={pts.map((p) => `${p.x},${p.y}`).join(" ")} fill="rgba(3,85,253,.14)" stroke={BLUE} strokeWidth={1.8} />
      {pts.map((p) => (
        <circle key={p.d.name} cx={p.x} cy={p.y} r={3} fill={BLUE} />
      ))}
      {pts.map((p) => (
        <text
          key={"l" + p.d.name}
          x={cx + (rMax + 11) * Math.cos(p.a)}
          y={cy + (rMax + 11) * Math.sin(p.a) + 3.5}
          className="dial-l"
        >
          {p.d.name.slice(0, 3).toLowerCase()}
        </text>
      ))}
    </svg>
  );
}
