import { Link } from 'react-router-dom';
import { Calendar, Edit3, FolderKanban, Trash2 } from 'lucide-react';
import Badge from '../common/Badge';
import Card from '../common/Card';
import { TASK_PRIORITY_STYLES, TASK_STATUSES } from '../../utils/constants';
import { formatDate, isTaskOverdue } from '../../utils/formatters';

export default function TaskList({
  tasks = [],
  showProjectColumn = true,
  updatingTaskId = null,
  onStatusChange,
  onDelete,
}) {
  return (
    <>
      {/* Desktop Table */}
      <Card className="hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Task</th>
                {showProjectColumn && <th className="px-4 py-3.5">Project</th>}
                <th className="px-4 py-3.5">Priority</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Due Date</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((task) => {
                const overdue = isTaskOverdue(task.dueDate, task.status);
                return (
                  <tr key={task._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">{task.title}</p>
                      {task.description && (
                        <p className="mt-0.5 max-w-md truncate text-xs text-slate-500">
                          {task.description}
                        </p>
                      )}
                    </td>

                    {showProjectColumn && (
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {task.project ? (
                          <Link
                            to={`/projects/${task.project._id}`}
                            className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-indigo-600"
                          >
                            <FolderKanban className="h-3.5 w-3.5 text-slate-400" />
                            <span>{task.project.name}</span>
                          </Link>
                        ) : (
                          '—'
                        )}
                      </td>
                    )}

                    <td className="px-4 py-3.5">
                      <Badge className={TASK_PRIORITY_STYLES[task.priority] || ''}>
                        {task.priority}
                      </Badge>
                    </td>

                    <td className="px-4 py-3.5">
                      <select
                        aria-label={`Change status for ${task.title}`}
                        value={task.status}
                        disabled={updatingTaskId === task._id}
                        onChange={(e) => onStatusChange(task._id, e.target.value)}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-60"
                      >
                        {TASK_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td
                      className={`px-4 py-3.5 text-xs ${
                        overdue ? 'font-semibold text-rose-600' : 'text-slate-600'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(task.dueDate)}
                        {overdue && <span className="text-[10px] uppercase">(Overdue)</span>}
                      </span>
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/tasks/${task._id}/edit`}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                          title="Edit task"
                        >
                          <Edit3 className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => onDelete(task)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete task"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Mobile Card List */}
      <div className="space-y-3 md:hidden">
        {tasks.map((task) => {
          const overdue = isTaskOverdue(task.dueDate, task.status);
          return (
            <Card key={task._id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">{task.title}</h3>
                  {showProjectColumn && task.project && (
                    <Link
                      to={`/projects/${task.project._id}`}
                      className="mt-1 inline-flex items-center gap-1 text-xs text-indigo-600"
                    >
                      <FolderKanban className="h-3 w-3" />
                      {task.project.name}
                    </Link>
                  )}
                </div>
                <Badge className={TASK_PRIORITY_STYLES[task.priority] || ''}>{task.priority}</Badge>
              </div>

              {task.description && (
                <p className="mt-2 text-xs text-slate-600 line-clamp-2">{task.description}</p>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <select
                  aria-label={`Change status for ${task.title}`}
                  value={task.status}
                  disabled={updatingTaskId === task._id}
                  onChange={(e) => onStatusChange(task._id, e.target.value)}
                  className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
                >
                  {TASK_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>

                <span className={`text-xs ${overdue ? 'font-semibold text-rose-600' : 'text-slate-500'}`}>
                  Due {formatDate(task.dueDate)}
                </span>

                <div className="flex items-center gap-1">
                  <Link
                    to={`/tasks/${task._id}/edit`}
                    className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                  >
                    <Edit3 className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => onDelete(task)}
                    className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
