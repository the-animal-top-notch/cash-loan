import {
  Area,
  AreaChart,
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

const USER_COLORS = {
  userSignups: '#ff6a00',
  loanApplications: '#2563eb',
  nominations: '#16a34a',
  reportedIssues: '#9333ea',
};

const ADMIN_COLORS = {
  loanReviews: '#c2410c',
  adminAccounts: '#0f766e',
  userUpdates: '#ca8a04',
};

const PIE_COLORS = ['#ff6a00', '#2563eb', '#16a34a', '#9333ea', '#c2410c', '#64748b'];

function ChartCard({ title, subtitle, children, className = '' }) {
  return (
    <section className={`admin-chart-card${className ? ` ${className}` : ''}`}>
      <div className="admin-chart-head">
        <h3>{title}</h3>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="admin-chart-body">{children}</div>
    </section>
  );
}

function AdminActivityCharts({ activityStats }) {
  if (!activityStats) {
    return <p className="admin-message">Loading activity charts...</p>;
  }

  const { timeline, userActivityTotals, adminActivityTotals, loanStatusBreakdown, dayRange } =
    activityStats;

  return (
    <div className="admin-charts-grid">
      <ChartCard
        title="User Activity Timeline"
        subtitle={`All user-side activity over the last ${dayRange} days.`}
      >
        <ResponsiveContainer width="100%" height={320}>
          <AreaChart data={timeline}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eadfce" />
            <XAxis dataKey="label" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            <Area
              type="monotone"
              dataKey="userSignups"
              name="Signups"
              stroke={USER_COLORS.userSignups}
              fill={USER_COLORS.userSignups}
              fillOpacity={0.18}
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="loanApplications"
              name="Loan Applications"
              stroke={USER_COLORS.loanApplications}
              fill={USER_COLORS.loanApplications}
              fillOpacity={0.18}
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="nominations"
              name="Nominations"
              stroke={USER_COLORS.nominations}
              fill={USER_COLORS.nominations}
              fillOpacity={0.18}
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="reportedIssues"
              name="Reported Issues"
              stroke={USER_COLORS.reportedIssues}
              fill={USER_COLORS.reportedIssues}
              fillOpacity={0.18}
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Admin Activity Timeline"
        subtitle={`Admin-side reviews and account management over the last ${dayRange} days.`}
      >
        <ResponsiveContainer width="100%" height={320}>
          <AreaChart data={timeline}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eadfce" />
            <XAxis dataKey="label" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            <Area
              type="monotone"
              dataKey="loanReviews"
              name="Loan Reviews"
              stroke={ADMIN_COLORS.loanReviews}
              fill={ADMIN_COLORS.loanReviews}
              fillOpacity={0.2}
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="adminAccounts"
              name="Admin Accounts"
              stroke={ADMIN_COLORS.adminAccounts}
              fill={ADMIN_COLORS.adminAccounts}
              fillOpacity={0.2}
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="userUpdates"
              name="User Updates"
              stroke={ADMIN_COLORS.userUpdates}
              fill={ADMIN_COLORS.userUpdates}
              fillOpacity={0.2}
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="User Activity Summary" subtitle="Total activity across the platform.">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={userActivityTotals} layout="vertical" margin={{ left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eadfce" />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
            <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="value" name="Total" radius={[0, 8, 8, 0]}>
              {userActivityTotals.map((entry, index) => (
                <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Admin Activity Summary" subtitle="Reviews, accounts, and user management.">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={adminActivityTotals} layout="vertical" margin={{ left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eadfce" />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
            <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="value" name="Total" radius={[0, 8, 8, 0]}>
              {adminActivityTotals.map((entry, index) => (
                <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Loan Application Status"
        subtitle="Breakdown of all non-draft loan applications."
        className="admin-chart-card--wide"
      >
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={loanStatusBreakdown}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={100}
              label={({ name, value }) => `${name}: ${value}`}
            >
              {loanStatusBreakdown.map((entry, index) => (
                <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

export default AdminActivityCharts;
