import { Check, X, Minus } from "lucide-react";

const ROWS = [
  {
    feature: "Auto-pause on anomaly",
    tradfi: true,
    manual: false,
    sentinel: true,
  },
  {
    feature: "Per-entity rate limiting",
    tradfi: true,
    manual: false,
    sentinel: true,
  },
  {
    feature: "No human in the loop",
    tradfi: true,
    manual: false,
    sentinel: true,
  },
  {
    feature: "Works on-chain 24/7",
    tradfi: null,
    manual: false,
    sentinel: true,
  },
  {
    feature: "Permissionless integration",
    tradfi: false,
    manual: true,
    sentinel: true,
  },
  {
    feature: "Response time",
    tradfi: "15 min halt",
    manual: "15-60 min",
    sentinel: "Same block",
  },
];

function CellIcon({ val }: { val: boolean | null | string }) {
  if (val === true) return <Check size={18} strokeWidth={2} color="var(--green)" />;
  if (val === false) return <X size={18} strokeWidth={2} color="var(--red)" />;
  if (val === null) return <Minus size={18} strokeWidth={2} color="var(--text-dim)" />;
  return <span className="comp-text-val">{val}</span>;
}

export default function ComparisonSection() {
  return (
    <section id="comparison" className="section">
      <div className="section-label">Context</div>
      <h2 className="section-title">
        Stock markets solved this in 1987.
      </h2>
      <p className="section-desc">
        After Black Monday, every major exchange adopted automatic circuit
        breakers. DeFi holds more than most exchanges — and still has nothing.
      </p>
      <div className="comp-table-wrap">
        <table className="comp-table">
          <thead>
            <tr>
              <th className="comp-feature-col"></th>
              <th>TradFi Exchanges</th>
              <th>Manual Pause</th>
              <th className="comp-highlight">SENTINEL</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.feature}>
                <td className="comp-feature">{r.feature}</td>
                <td className="comp-cell"><CellIcon val={r.tradfi} /></td>
                <td className="comp-cell"><CellIcon val={r.manual} /></td>
                <td className="comp-cell comp-highlight"><CellIcon val={r.sentinel} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
