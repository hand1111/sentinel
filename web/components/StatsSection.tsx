import { PROGRAM } from "@/config/site";

export default function StatsSection() {
  const stats = [
    { value: PROGRAM.binarySize, label: "On-chain binary" },
    { value: `${PROGRAM.testsPassing}/${PROGRAM.testsTotal}`, label: "Tests passing" },
    { value: "<1s", label: "Confirmation time" },
    { value: String(PROGRAM.instructions.length), label: "Instructions" },
  ];

  return (
    <section className="section">
      <div className="section-label">Protocol</div>
      <h2 className="section-title">Built for production</h2>
      <div className="stats-grid">
        {stats.map((s) => (
          <div key={s.label} className="stat-card">
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
