import Card from '../common/Card';

export default function StatusDistributionCard({
  taskStatusDistribution,
  taskPriorityDistribution,
  totalTasks,
  completionPercentage,
}) {
  const statusItems = [
    {
      label: 'Completed',
      count: taskStatusDistribution?.Completed || 0,
      barColor: 'bg-emerald-500',
      dotColor: 'bg-emerald-500',
    },
    {
      label: 'In Progress',
      count: taskStatusDistribution?.['In Progress'] || 0,
      barColor: 'bg-blue-500',
      dotColor: 'bg-blue-500',
    },
    {
      label: 'Todo (Pending)',
      count: taskStatusDistribution?.Todo || 0,
      barColor: 'bg-slate-400',
      dotColor: 'bg-slate-400',
    },
  ];

  const priorityItems = [
    { label: 'High Priority', count: taskPriorityDistribution?.High || 0, color: 'text-rose-600 bg-rose-50' },
    { label: 'Medium Priority', count: taskPriorityDistribution?.Medium || 0, color: 'text-amber-700 bg-amber-50' },
    { label: 'Low Priority', count: taskPriorityDistribution?.Low || 0, color: 'text-slate-700 bg-slate-100' },
  ];

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Task Status Distribution</h2>
          <p className="text-xs text-slate-500">Breakdown across {totalTasks} total tasks</p>
        </div>
        <div className="text-right">
          <span className="text-xl font-bold text-indigo-600">{completionPercentage}%</span>
          <p className="text-[11px] font-medium text-slate-500">Completion rate</p>
        </div>
      </div>

      {/* Stacked Overview Bar */}
      <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 flex">
        {totalTasks > 0 &&
          statusItems.map((item) => {
            const pct = (item.count / totalTasks) * 100;
            if (pct <= 0) return null;
            return (
              <div
                key={item.label}
                style={{ width: `${pct}%` }}
                className={item.barColor}
                title={`${item.label}: ${item.count}`}
              />
            );
          })}
      </div>

      <div className="mt-5 space-y-3">
        {statusItems.map((item) => {
          const pct = totalTasks > 0 ? Math.round((item.count / totalTasks) * 100) : 0;
          return (
            <div key={item.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 font-medium text-slate-700">
                  <span className={`h-2.5 w-2.5 rounded-full ${item.dotColor}`} />
                  <span>{item.label}</span>
                </div>
                <span className="font-semibold text-slate-900">
                  {item.count} <span className="font-normal text-slate-500">({pct}%)</span>
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${item.barColor}`} style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <p className="mb-2.5 text-xs font-medium text-slate-500">Priority Breakdown</p>
        <div className="grid grid-cols-3 gap-2">
          {priorityItems.map((item) => (
            <div key={item.label} className={`rounded-lg px-3 py-2 text-center ${item.color}`}>
              <p className="text-base font-bold">{item.count}</p>
              <p className="text-[11px] font-medium">{item.label.replace(' Priority', '')}</p>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
