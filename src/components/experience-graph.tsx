import { timelineEntries, type TimelineEntry } from "@/data/experience";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const trackColor = { education: "var(--lang-typescript)", work: "var(--accent)" } as const;

/** "YYYY-MM" -> fractional year. */
const toYearFloat = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return y + (m - 1) / 12;
};

const label = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};

/** Same month anchor as the wave (see next.config.ts BUILD_MONTH). */
const nowFloat = toYearFloat(process.env.BUILD_MONTH ?? "2026-12");
const START = Math.floor(Math.min(...timelineEntries.map((e) => toYearFloat(e.start))));
const END = Math.ceil(nowFloat);
const YEAR_COUNT = END - START;

const period = (e: TimelineEntry) => `${label(e.start)} – ${e.end ? label(e.end) : "Present"}`;

function pct(yearFloat: number): number {
  return ((yearFloat - START) / YEAR_COUNT) * 100;
}

const trackGrid = {
  backgroundImage: `repeating-linear-gradient(to right, var(--color-border) 0, var(--color-border) 1px, transparent 1px, transparent calc(100% / ${YEAR_COUNT}))`,
};

/**
 * At-a-glance gantt of every stint: education in blue, work in green, with
 * a dashed line at the build month. The wave above explores it month by
 * month; this names each span and its dates directly.
 */
export function ExperienceGraph() {
  const entries = [...timelineEntries].reverse();
  return (
    <div
      className="mt-3 border-t border-border pt-3 select-none"
      role="img"
      aria-label={`Timeline of education and work from ${START} to ${END}`}
    >
      {/* Year ticks, aligned with the tracks below. */}
      <div className="flex">
        <div className="w-36 flex-none sm:w-44" aria-hidden="true" />
        <div className="relative h-5 flex-1">
          {Array.from({ length: YEAR_COUNT }, (_, i) => START + i).map((year) => (
            <span
              key={year}
              // Small screens only fit every third year label.
              className={`absolute font-mono text-[10px] text-muted tabular-nums ${
                year % 3 === 0 ? "" : "hidden sm:inline"
              }`}
              style={{ left: `${pct(year)}%` }}
            >
              {year}
            </span>
          ))}
        </div>
      </div>

      {entries.map((entry) => {
        const left = pct(toYearFloat(entry.start));
        const right = pct(entry.end ? toYearFloat(entry.end) : nowFloat);
        const width = Math.max(right - left, 0.8);
        return (
          <div key={entry.id} className="flex items-center gap-3 py-2">
            <div className="w-36 flex-none sm:w-44">
              <div className="text-xs leading-tight font-medium text-primary">{entry.title}</div>
              <div className="truncate text-[11px] leading-tight text-muted">{entry.org}</div>
              <div className="font-mono text-[10px] text-muted tabular-nums">
                {entry.track.toUpperCase()} · {period(entry)}
              </div>
            </div>
            <div className="relative h-7 flex-1" style={trackGrid}>
              {/* build month */}
              <span
                aria-hidden="true"
                className="absolute top-0 bottom-0 border-l border-dashed border-[var(--color-muted)]"
                style={{ left: `${pct(nowFloat)}%` }}
              />
              <span
                title={`${entry.title} · ${entry.org} · ${period(entry)}`}
                className="absolute top-1/2 h-3 -translate-y-1/2 rounded-[3px]"
                style={{ left: `${left}%`, width: `${width}%`, backgroundColor: trackColor[entry.track] }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
