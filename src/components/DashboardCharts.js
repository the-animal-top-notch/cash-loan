import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getFinancialInsights } from '../api/dashboard';

const COLORS = ['#f58220', '#ffc38a', '#6b7280'];
const AXIS_TICK = { fill: '#6b7280', fontSize: 12 };

const formatCurrency = (value) =>
  `N$ ${Number(value || 0).toLocaleString('en-NA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatAxisAmount = (value) =>
  value >= 1000 ? `${Number((value / 1000).toFixed(1))}k` : value;

function DashboardCharts({ token }) {
  const [insights, setInsights] = useState(null);
  const [hasError, setHasError] = useState(false);

  const loadInsights = useCallback(async () => {
    setHasError(false);

    try {
      const response = await getFinancialInsights(token);

      if (!Array.isArray(response?.data?.balanceTrend)) {
        throw new Error('Unexpected financial insights response');
      }

      setInsights(response.data);
    } catch {
      setHasError(true);
    }
  }, [token]);

  useEffect(() => {
    loadInsights();
  }, [loadInsights]);

  return (
    <section className="charts-section">
      <div className="section-head">
        <h2>Financial Insights</h2>
        <p>Visual overview of your loan balance, repayments, and cost breakdown.</p>
      </div>

      {hasError ? (
        <div className="chart-card charts-message" role="alert">
          <p>We could not load your financial insights.</p>
          <button type="button" className="btn-secondary" onClick={loadInsights}>
            Try again
          </button>
        </div>
      ) : !insights ? (
        <div className="chart-card charts-message">
          <p>Loading your financial insights...</p>
        </div>
      ) : !insights.hasLoanHistory ? (
        <div className="chart-card charts-message">
          <p>Your insights will appear here once your first loan is approved.</p>
        </div>
      ) : (
        <InsightCharts insights={insights} />
      )}
    </section>
  );
}

function InsightCharts({ insights }) {
  const { balanceTrend, monthlyRepayments, outstanding, credit } = insights;
  const breakdown = [
    { name: 'Principal', value: outstanding.principal },
    { name: 'Interest', value: outstanding.interest },
    { name: 'NAMFISA fee', value: outstanding.fees },
  ];
  const hasOutstanding = outstanding.total > 0;
  const hasRepayments = monthlyRepayments.some((item) => item.amount > 0);

  return (
    <div className="charts-grid">
      <article className="chart-card chart-card--wide">
        <div className="chart-card-head">
          <h3>Loan Balance Trend</h3>
          <span>Last {balanceTrend.length} months</span>
        </div>
        <div className="chart-wrap">
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={balanceTrend}>
              <defs>
                <linearGradient id="balanceGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f58220" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#f58220" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#eceff3" />
              <XAxis dataKey="label" tick={AXIS_TICK} />
              <YAxis tick={AXIS_TICK} tickFormatter={formatAxisAmount} />
              <Tooltip formatter={(value) => [formatCurrency(value), 'Balance']} />
              <Area
                type="linear"
                dataKey="balance"
                stroke="#f58220"
                strokeWidth={3}
                fill="url(#balanceGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </article>

      <article className="chart-card">
        <div className="chart-card-head">
          <h3>Outstanding Breakdown</h3>
          <span>{hasOutstanding ? formatCurrency(outstanding.total) : 'Current loan'}</span>
        </div>
        {hasOutstanding ? (
          <>
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={breakdown}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={2}
                  >
                    {breakdown.map((entry, index) => (
                      <Cell key={entry.name} fill={COLORS[index]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="chart-legend">
              {breakdown.map((item, index) => (
                <span key={item.name}>
                  <i style={{ background: COLORS[index] }} aria-hidden="true" />
                  {item.name}: {formatCurrency(item.value)}
                </span>
              ))}
            </div>
          </>
        ) : (
          <p className="chart-empty">You have no outstanding balance.</p>
        )}
      </article>

      <article className="chart-card">
        <div className="chart-card-head">
          <h3>Monthly Repayments</h3>
          <span>Last {monthlyRepayments.length} months</span>
        </div>
        {hasRepayments ? (
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={monthlyRepayments}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eceff3" vertical={false} />
                <XAxis dataKey="label" tick={AXIS_TICK} />
                <YAxis tick={AXIS_TICK} tickFormatter={formatAxisAmount} />
                <Tooltip formatter={(value) => [formatCurrency(value), 'Repaid']} />
                <Bar dataKey="amount" fill="#f58220" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="chart-empty">No repayments received in this period.</p>
        )}
      </article>

      <article className="chart-card chart-card--metric">
        <div className="chart-card-head">
          <h3>Credit Utilization</h3>
          <span>Of {formatCurrency(credit.limit)} limit</span>
        </div>
        <div className="utilization-ring" style={{ '--utilization': `${credit.usedPercent}%` }}>
          <div className="utilization-ring-inner">
            <strong>{credit.usedPercent}%</strong>
            <span>Used</span>
          </div>
        </div>
        <p className="utilization-copy">
          {hasOutstanding
            ? `${formatCurrency(credit.used)} of the amount you borrowed is still to be repaid, excluding interest and fees.`
            : 'You are not using any of your credit limit.'}
        </p>
      </article>
    </div>
  );
}

export default DashboardCharts;
