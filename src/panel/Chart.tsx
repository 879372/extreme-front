import { useState } from "react";
import type { Summary } from "./api";
import { brl, monthName } from "./format";

const compact = (n: number) => n >= 1000 ? `${(n / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : n.toLocaleString("pt-BR", { maximumFractionDigits: 0 });
function niceMax(value: number) {
  if (value <= 0) return 100;
  const unit = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 2.5, 5, 10].map(m => m * unit).find(m => m >= value)!;
}

export default function Chart({ history }: { history: Summary["history"] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(...history.flatMap(h => [Number(h.income), Number(h.expense)])));
  const shown = active === null ? null : history[active];
  return <figure className="chart">
    <div className="chart-top">
      <ul><li><i className="income" />Entrou</li><li><i className="expense" />Saiu</li></ul>
      <p aria-hidden>{shown && <>{monthName(shown.month)}: <b>{brl(shown.income)}</b> / <b>{brl(shown.expense)}</b></>}</p>
    </div>
    <div className="plot" aria-hidden onMouseLeave={() => setActive(null)}>
      {[1, .5, 0].map(step => <span className="grid" key={step} style={{ bottom: `${step * 100}%` }}><em>{compact(max * step)}</em></span>)}
      <div className="cols">{history.map((h, i) => <div key={h.month} className={active === i ? "on" : ""} onMouseEnter={() => setActive(i)}>
        <i className="income" style={{ height: `${Number(h.income) / max * 100}%` }} /><i className="expense" style={{ height: `${Number(h.expense) / max * 100}%` }} />
      </div>)}</div>
    </div>
    <div className="months" aria-hidden>{history.map(h => <span key={h.month}>{monthName(h.month, "short")}</span>)}</div>
    <table className="sr"><caption>Entradas e saídas por mês</caption><thead><tr><th>Mês</th><th>Entrou</th><th>Saiu</th></tr></thead><tbody>{history.map(h => <tr key={h.month}><td>{monthName(h.month)}</td><td>{brl(h.income)}</td><td>{brl(h.expense)}</td></tr>)}</tbody></table>
  </figure>;
}
