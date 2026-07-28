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

const COLORS = ['#f58220', '#ff9a3c', '#6b7280'];

const balanceTrend = [
  { month: 'Jan', balance: 4200 },
  { month: 'Feb', balance: 3900 },
  { month: 'Mar', balance: 3600 },
  { month: 'Apr', balance: 3400 },
  { month: 'May', balance: 3200 },
];

const repaymentBreakdown = [
  { name: 'Principal', value: 3200 },
  { name: 'Interest', value: 960 },
  { name: 'Fees', value: 40 },
];

const paymentHistory = [
  { month: 'Mar', amount: 240 },
  { month: 'Apr', amount: 240 },
  { month: 'May', amount: 240 },
  { month: 'Jun', amount: 240 },
];

const formatCurrency = (value) => `N$ ${value.toLocaleString('en-NA')}`;

function DashboardCharts() {
  return (
    <section className="charts-section">
      <div className="section-head">
        <h2>Financial Insights</h2>
        <p>Visual overview of your loan balance, repayments, and cost breakdown.</p>
      </div>

      <div className="charts-grid">
        <article className="chart-card chart-card--wide">
          <div className="chart-card-head">
            <h3>Loan Balance Trend</h3>
            <span>Last 5 months</span>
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
                <XAxis dataKey="month" tick={{ fill: '#6b7280', fontSize: 12 }} />
                <YAxis
                  tick={{ fill: '#6b7280', fontSize: 12 }}
                  tickFormatter={(value) => `${value / 1000}k`}
                />
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                <Area
                  type="monotone"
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
            <span>Current loan</span>
          </div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={repaymentBreakdown}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                >
                  {repaymentBreakdown.map((entry, index) => (
                    <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-legend">
            {repaymentBreakdown.map((item, index) => (
              <span key={item.name}>
                <i style={{ background: COLORS[index] }} aria-hidden="true" />
                {item.name}
              </span>
            ))}
          </div>
        </article>

        <article className="chart-card">
          <div className="chart-card-head">
            <h3>Monthly Repayments</h3>
            <span>Recent payments</span>
          </div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={paymentHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eceff3" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#6b7280', fontSize: 12 }} />
                <YAxis tick={{ fill: '#6b7280', fontSize: 12 }} />
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                <Bar dataKey="amount" fill="#f58220" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="chart-card chart-card--metric">
          <div className="chart-card-head">
            <h3>Credit Utilization</h3>
            <span>Of N$ 5,000 limit</span>
          </div>
          <div className="utilization-ring" style={{ '--utilization': '64%' }}>
            <div className="utilization-ring-inner">
              <strong>64%</strong>
              <span>Used</span>
            </div>
          </div>
          <p className="utilization-copy">
            N$ 3,200 outstanding with N$ 1,800 available to borrow.
          </p>
        </article>
      </div>
    </section>
  );
}

export default DashboardCharts;
