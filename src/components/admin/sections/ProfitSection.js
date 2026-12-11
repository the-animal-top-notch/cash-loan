import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency, formatDate, statusClass } from '../../../pages/admin/adminFormatters';

const DEMOGRAPHIC_COLORS = ['#ff6a00', '#2563eb', '#16a34a', '#9333ea', '#c2410c', '#0f766e'];

function formatMonthLabel(monthValue) {
  if (!monthValue || monthValue === 'all') {
    return 'All Time';
  }
  const [year, month] = monthValue.split('-').map(Number);
  if (!year || !month) return monthValue;
  return new Date(year, month - 1, 1).toLocaleDateString('en-NA', {
    month: 'long',
    year: 'numeric',
  });
}

function ProfitSection({ profitSummary, profitMonth, setProfitMonth, isLoading }) {
  const monthLabel = formatMonthLabel(profitMonth);

  const monthControls = (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
      <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.9rem', fontWeight: 600 }}>
        Month:
        <input
          type="month"
          value={profitMonth === 'all' ? '' : profitMonth}
          onChange={(event) => {
            const next = event.target.value;
            if (next) {
              setProfitMonth(next);
            }
          }}
          style={{ padding: '0.45rem 0.65rem', borderRadius: '8px', border: '1px solid #dfd3c3' }}
        />
      </label>
      <button
        type="button"
        className="admin-btn"
        onClick={() =>
          setProfitMonth(profitMonth === 'all' ? new Date().toISOString().slice(0, 7) : 'all')
        }
      >
        {profitMonth === 'all' ? 'This Month' : 'All Time'}
      </button>
    </div>
  );

  if (isLoading || !profitSummary) {
    return (
      <section className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <h2>Loan Profit &amp; Demographic Statistics</h2>
            <p>Profit, NAMFISA fees, and demographic breakdown for {monthLabel}.</p>
          </div>
          {monthControls}
        </div>
        <p className="admin-message">Loading profit statistics...</p>
      </section>
    );
  }

  const { summary, byStatus = [], byRegion = [], byAgeGroup = [], loans = [] } = profitSummary;

  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h2>Loan Profit &amp; Demographic Statistics</h2>
          <p>
            Interest profit and NAMFISA fees for <strong>{monthLabel}</strong> across approved, active, and closed loans.
          </p>
        </div>
        {monthControls}
      </div>

      <div className="admin-stats-grid" style={{ marginBottom: '1.5rem' }}>
        <article className="admin-stat-card">
          <span>Profit Made ({monthLabel})</span>
          <strong>{formatCurrency(summary.totalInterestProfit)}</strong>
          <small>Interest earned · {summary.profitMarginPercent}% return on principal</small>
        </article>

        <article className="admin-stat-card">
          <span>Fee to Pay to NAMFISA ({monthLabel})</span>
          <strong>{formatCurrency(summary.totalNamfisaFees)}</strong>
          <small>Total NAMFISA fee payable for {monthLabel}</small>
        </article>

        <article className="admin-stat-card">
          <span>Realized Profit (Closed)</span>
          <strong>{formatCurrency(summary.realizedProfit)}</strong>
          <small>From fully repaid loans</small>
        </article>

        <article className="admin-stat-card">
          <span>Projected Profit (Open)</span>
          <strong>{formatCurrency(summary.projectedProfit)}</strong>
          <small>Approved &amp; active loans</small>
        </article>

        <article className="admin-stat-card">
          <span>Total Disbursed</span>
          <strong>{formatCurrency(summary.totalDisbursed)}</strong>
          <small>{summary.totalLoans} funded loan{summary.totalLoans === 1 ? '' : 's'}</small>
        </article>

        <article className="admin-stat-card">
          <span>Total Collected</span>
          <strong>{formatCurrency(summary.totalCollected)}</strong>
          <small>Repayable: {formatCurrency(summary.totalRepayable)}</small>
        </article>
      </div>

      <div className="admin-charts-grid" style={{ marginBottom: '1.75rem' }}>
        <section className="admin-chart-card">
          <div className="admin-chart-head">
            <h3>Profit by Region</h3>
            <p>Interest profit and principal disbursed across Namibian regions.</p>
          </div>
          <div className="admin-chart-body">
            {byRegion.length === 0 ? (
              <p className="admin-message">No regional loan data yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={byRegion}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eadfce" />
                  <XAxis dataKey="region" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                  <Legend />
                  <Bar dataKey="totalInterestProfit" name="Interest Profit" fill="#ff6a00" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="totalDisbursed" name="Principal Disbursed" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="admin-chart-card">
          <div className="admin-chart-head">
            <h3>Profit by Age Group</h3>
            <p>Share of interest profit generated by borrower age bracket.</p>
          </div>
          <div className="admin-chart-body">
            {byAgeGroup.length === 0 ? (
              <p className="admin-message">No age group loan data yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={byAgeGroup}
                    dataKey="totalInterestProfit"
                    nameKey="ageGroup"
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    label={({ ageGroup, count }) => `${ageGroup} (${count})`}
                  >
                    {byAgeGroup.map((entry, index) => (
                      <Cell
                        key={entry.ageGroup}
                        fill={DEMOGRAPHIC_COLORS[index % DEMOGRAPHIC_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      <h3 style={{ margin: '0 0 0.75rem' }}>Breakdown by Loan Status</h3>
      <div className="admin-table-wrap" style={{ marginBottom: '1.75rem' }}>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>Loans</th>
              <th>Principal Disbursed</th>
              <th>Interest Profit</th>
              <th>NAMFISA Fees</th>
              <th>Total Repayable</th>
            </tr>
          </thead>
          <tbody>
            {byStatus.map((row) => (
              <tr key={row.status}>
                <td data-label="Status">
                  <span className={statusClass(row.label)}>{row.label}</span>
                </td>
                <td data-label="Loans">{row.count}</td>
                <td data-label="Principal Disbursed">{formatCurrency(row.totalDisbursed)}</td>
                <td data-label="Interest Profit">
                  <strong>{formatCurrency(row.totalInterestProfit)}</strong>
                </td>
                <td data-label="NAMFISA Fees">{formatCurrency(row.totalNamfisaFees)}</td>
                <td data-label="Total Repayable">{formatCurrency(row.totalRepayable)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 style={{ margin: '0 0 0.75rem' }}>Profit per Loan</h3>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Applicant</th>
              <th>Principal</th>
              <th>Interest (Profit)</th>
              <th>NAMFISA Fee</th>
              <th>Total Repayable</th>
              <th>Status</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {loans.length === 0 ? (
              <tr>
                <td colSpan="7">No funded loans found yet.</td>
              </tr>
            ) : (
              loans.map((loan) => (
                <tr key={loan.id}>
                  <td data-label="Applicant">
                    <strong>{loan.applicantName}</strong>
                    {loan.phone && (
                      <div>
                        <small>{loan.phone}</small>
                      </div>
                    )}
                  </td>
                  <td data-label="Principal">{formatCurrency(loan.loanAmount)}</td>
                  <td data-label="Interest (Profit)">
                    <strong>{formatCurrency(loan.interestAmount)}</strong>
                  </td>
                  <td data-label="NAMFISA Fee">{formatCurrency(loan.namfisaFee)}</td>
                  <td data-label="Total Repayable">{formatCurrency(loan.totalRepayable)}</td>
                  <td data-label="Status">
                    <span className={statusClass(loan.displayStatus)}>{loan.displayStatus}</span>
                  </td>
                  <td data-label="Date">{formatDate(loan.createdAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default ProfitSection;
