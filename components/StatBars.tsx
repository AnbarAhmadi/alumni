// A bar list for /admin/stats (Week 11, ddd.md Statistics): plain CSS bars, no chart library.
// Each row is text first (label, number and percent), so a screen reader or a text browser
// gets everything; the bar itself is decoration (aria-hidden). Its width is the count divided
// by the largest count of the list. Brand colours only (globals.css .bars).
export type Bar = { label: string; count: number };

export default function StatBars({ title, id, bars, total, unit = "alumni" }: { title: string; id: string; bars: Bar[]; total: number; unit?: string }) {
  const largest = Math.max(1, ...bars.map((bar) => bar.count));
  const percent = (count: number) => (total > 0 ? Math.round((count / total) * 100) : 0);

  return (
    <section className="card stat-card" aria-labelledby={id}>
      <h2 id={id} className="card-title">{title}</h2>
      {bars.length === 0 ? (
        <p className="muted">No data yet.</p>
      ) : (
        <ul className="bars">
          {bars.map((bar) => (
            <li key={bar.label} className="bar-row">
              <span className="bar-label">{bar.label}</span>
              <span className="bar-track" aria-hidden="true">
                <span className="bar-fill" style={{ width: `${(bar.count / largest) * 100}%` }} />
              </span>
              <span className="bar-value">
                {bar.count}
                <span className="visually-hidden"> {unit},</span> <span className="muted">({percent(bar.count)}%)</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
