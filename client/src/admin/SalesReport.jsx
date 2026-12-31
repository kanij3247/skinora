import React, { useState } from 'react';
import { AlertTriangle, Lightbulb, Printer, Sparkles, ThumbsUp } from 'lucide-react';
import { api } from '../api/backendApi.js';
import { formatTaka } from '../context/ShoppingCartContext.jsx';

/**
 * "AI Report" tab of the admin dashboard: a weekly or monthly sales report.
 * The server calculates all numbers and Google Gemini writes the text (server/src/services/salesReportService.js).
 */
const PERIODS = [
  ['weekly', 'Weekly', 'last 7 days'],
  ['monthly', 'Monthly', 'last 30 days']
];
const LANGUAGES = [
  ['en', 'English'],
  ['bn', 'বাংলা']
];

/** '2026-12-31' → '31 Dec' or '31 Dec 2026' */
const showDay = (day, year) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(year ? { year: 'numeric' } : {}),
    timeZone: 'UTC'
  });

/** One big number with its change compared with the days before. */
function NumberCard({ label, value, change, days }) {
  const up = change > 0;
  return (
    <div className="kpi-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small className={change ? (up ? 'is-up' : 'is-down') : ''}>
        {change === null
          ? `Nothing in the ${days} days before`
          : change === 0
          ? `Same as the ${days} days before`
          : `${up ? '▲' : '▼'} ${Math.abs(change)}% vs the ${days} days before`}
      </small>
    </div>
  );
}

/** The next round number above the highest day, for the top line of the chart. */
const roundUp = (n) => {
  const size = 10 ** Math.floor(Math.log10(Math.max(n, 1)));
  return [1, 2, 4, 6, 8, 10].map((x) => x * size).find((x) => x >= n);
};

/** Revenue per day, one bar for each day. Point at a bar (or use Tab) to see its numbers. */
function DailyChart({ daily }) {
  const top = roundUp(Math.max(...daily.map((d) => d.revenue)));
  const labelEvery = daily.length > 10 ? 5 : 1;
  return (
    <div className="report-chart">
      <div className="report-chart-lines" aria-hidden="true">
        {[top, top / 2, 0].map((n) => (
          <span key={n}>{formatTaka(n)}</span>
        ))}
      </div>
      <div className="report-bars">
        {daily.map((d, i) => {
          const text = `${showDay(d.date)}: ${formatTaka(d.revenue)}, ${d.orders} ${d.orders === 1 ? 'order' : 'orders'}`;
          return (
            <div key={d.date} className="report-day" tabIndex={0} role="img" aria-label={text}>
              <i style={{ height: `${(d.revenue / top) * 100}%` }} />
              <span className="report-tip">{text}</span>
              {(daily.length - 1 - i) % labelEvery === 0 && <small>{showDay(d.date)}</small>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SmallTable({ title, head, rows, empty = 'Nothing in this period.' }) {
  return (
    <div className="report-block">
      <h4>{title}</h4>
      {rows.length ? (
        <table className="admin-table">
          <thead>
            <tr>{head.map((h) => <th key={h}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row[0]}>{row.map((cell, i) => <td key={head[i]}>{cell}</td>)}</tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>{empty}</p>
      )}
    </div>
  );
}

function Points({ icon: Icon, title, points }) {
  if (!points.length) return null;
  return (
    <div>
      <h4>
        <Icon size={16} /> {title}
      </h4>
      <ul>
        {points.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
    </div>
  );
}

/** What the AI wrote, or why there is no text. */
function AiText({ ai, aiMessage, language }) {
  if (!ai) return <div className="admin-alert is-warn">{aiMessage}</div>;
  const bangla = language === 'bn';
  return (
    <section className="report-ai" lang={language}>
      <div className="report-ai-label">
        <Sparkles size={14} /> {bangla ? 'AI বিশ্লেষণ' : 'AI analysis'}
      </div>
      {ai.headline && <h3>{ai.headline}</h3>}
      <p>{ai.summary}</p>
      <div className="report-points">
        <Points icon={ThumbsUp} title={bangla ? 'যা ভালো চলছে' : 'Going well'} points={ai.goingWell} />
        <Points icon={AlertTriangle} title={bangla ? 'যেদিকে নজর দরকার' : 'Needs attention'} points={ai.needsAttention} />
        <Points icon={Lightbulb} title={bangla ? 'এখন যা করা যায়' : 'What to do next'} points={ai.suggestions} />
      </div>
      <small>
        {bangla
          ? 'লেখাটা Google Gemini-র। সংখ্যাগুলো দোকানের ডেটাবেজ থেকে হিসাব করা।'
          : 'Text by Google Gemini. The numbers are calculated from the shop database.'}
      </small>
    </section>
  );
}

function ReportView({ report }) {
  const { totals, change, days } = report;
  const card = (key) => ({ change: change[key], days });
  const counts = (group) => Object.entries(group).sort((a, b) => b[1] - a[1]);
  return (
    <article className="report">
      <header className="report-title">
        <h2>{report.period === 'weekly' ? 'Weekly' : 'Monthly'} Sales Report</h2>
        <span>
          Skinora · {showDay(report.from, true)} – {showDay(report.to, true)}
        </span>
      </header>

      <div className="admin-kpi-grid">
        <NumberCard label="Revenue" value={formatTaka(totals.revenue)} {...card('revenue')} />
        <NumberCard label="Sold orders" value={totals.soldOrders} {...card('soldOrders')} />
        <NumberCard label="Average order" value={formatTaka(totals.averageOrder)} {...card('averageOrder')} />
        <NumberCard label="Items sold" value={totals.itemsSold} {...card('itemsSold')} />
      </div>
      <p className="report-note">
        Orders placed: {totals.placedOrders}. Not counted as sold: {totals.cancelledOrders} cancelled,{' '}
        {totals.onlinePaymentNotFinished} with an unfinished online payment. Revenue includes the delivery charge.
      </p>

      <AiText {...report} />

      <div className="report-block">
        <h4>Revenue per day</h4>
        <DailyChart daily={report.daily} />
      </div>

      <SmallTable
        title="Best-selling products"
        head={['Product', 'Pieces', 'Sales']}
        rows={report.topProducts.map((p) => [p.name, p.quantity, formatTaka(p.amount)])}
      />
      <div className="report-columns">
        <SmallTable title="Order status" head={['Status', 'Orders']} rows={counts(report.byStatus)} />
        <SmallTable title="Payment" head={['Method', 'Sold orders']} rows={counts(report.byPayment)} />
        <SmallTable title="Delivery area" head={['Area', 'Sold orders']} rows={counts(report.byArea)} />
      </div>
    </article>
  );
}

export default function SalesReport() {
  const [period, setPeriod] = useState('weekly');
  const [language, setLanguage] = useState('en');
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleMake = async () => {
    setBusy(true);
    setError('');
    try {
      setReport(await api.admin.makeReport(period, language));
    } catch (err) {
      setError(err.message || 'Could not make the report.');
    } finally {
      setBusy(false);
    }
  };

  // While printing, the css hides everything except the report. "Save as PDF" is in the same print window.
  const handlePrint = () => {
    document.body.classList.add('print-report');
    window.addEventListener('afterprint', () => document.body.classList.remove('print-report'), { once: true });
    window.print();
  };

  const choices = (all, value, onChoose) =>
    all.map(([key, label, hint]) => (
      <button
        key={key}
        type="button"
        className={`tab-chip ${value === key ? 'is-active' : ''}`}
        aria-pressed={value === key}
        disabled={busy}
        onClick={() => onChoose(key)}
      >
        {label}
        {hint && ` (${hint})`}
      </button>
    ));

  return (
    <div>
      <div className="report-controls">
        <h3>AI Report</h3>
        <p>Choose a period. The report is made from your orders, and the AI explains what the numbers mean.</p>
        <div>{choices(PERIODS, period, setPeriod)}</div>
        <div>{choices(LANGUAGES, language, setLanguage)}</div>
        <div>
          <button type="button" className="btn btn-wine" disabled={busy} onClick={handleMake}>
            <Sparkles size={15} /> {busy ? 'Making the report...' : 'Generate Report'}
          </button>
          {report && !busy && (
            <button type="button" className="btn btn-outline" onClick={handlePrint}>
              <Printer size={15} /> Print / Save PDF
            </button>
          )}
        </div>
        {error && <div className="admin-alert is-error" role="alert">{error}</div>}
      </div>
      <div aria-live="polite" aria-busy={busy} style={{ opacity: busy ? 0.45 : 1 }}>
        {report && <ReportView report={report} />}
      </div>
    </div>
  );
}
