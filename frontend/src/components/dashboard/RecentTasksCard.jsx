import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, CheckSquare } from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';
import { TASK_PRIORITY_STYLES, TASK_STATUS_STYLES } from '../../utils/constants';
import { formatDate, isTaskOverdue } from '../../utils/formatters';

export default function RecentTasksCard({ tasks = [] }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Recent Tasks</h2>
          <p className="text-xs text-slate-500">Most recently created development tasks</p>
        </div>
        <Link
          to="/tasks"
          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
        >
          View all
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {!tasks.length ? (
        <div className="mt-6 flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 py-8 text-center">
          <CheckSquare className="h-7 w-7 text-slate-400" />
          <p className="mt-2 text-sm font-medium text-slate-700">No tasks yet</p>
          <p className="mt-0.5 text-xs text-slate-500">Add tasks to track daily development progress.</p>
          <Link
            to="/tasks/new"
            className="mt-3 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
          >
            Create Task
          </Link>
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium uppercase tracking-wider text-slate-500">
                <th className="pb-2.5 pr-4">Task</th>
                <th className="pb-2.5 pr-4">Project</th>
                <th className="pb-2.5 pr-4">Priority</th>
                <th className="pb-2.5 pr-4">Status</th>
                <th className="pb-2.5 text-right">Due Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((task) => {
                const overdue = isTaskOverdue(task.dueDate, task.status);
                return (
                  <tr key={task._id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-medium text-slate-900">
                      <Link to={`/tasks/${task._id}/edit`} className="hover:text-indigo-600">
                        {task.title}
                      </Link>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-600">
                      {task.project ? (
                        <Link
                          to={`/projects/${task.project._id}`}
                          className="hover:text-indigo-600 hover:underline"
                        >
                          {task.project.name}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge className={TASK_PRIORITY_STYLES[task.priority] || ''}>
                        {task.priority}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge className={TASK_STATUS_STYLES[task.status] || ''}>{task.status}</Badge>
                    </td>
                    <td
                      className={`py-3 text-right text-xs ${
                        overdue ? 'font-semibold text-rose-600' : 'text-slate-500'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(task.dueDate)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
