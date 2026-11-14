import AdminActivityCharts from '../../AdminActivityCharts';

function StatsSection({ activityStats, isLoading }) {
  return <AdminActivityCharts activityStats={isLoading ? null : activityStats} />;
}

export default StatsSection;
