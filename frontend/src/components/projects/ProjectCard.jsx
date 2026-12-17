import { Link } from 'react-router-dom';
import { Calendar, Edit3, Eye, Trash2 } from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';
import { PROJECT_STATUS_STYLES } from '../../utils/constants';
import { formatDate } from '../../utils/formatters';

export default function ProjectCard({ project, onDelete }) {
  const stats = project.taskStats || { total: 0, completed: 0, inProgress: 0, todo: 0 };
  const progress = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  return (
    <Card className="flex flex-col justify-between p-5 transition-shadow hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-3">
          <Link
            to={`/projects/${project._id}`}
            className="text-base font-semibold text-slate-900 hover:text-indigo-600 line-clamp-1"
          >
            {project.name}
          </Link>
          <Badge className={PROJECT_STATUS_STYLES[project.status] || ''}>{project.status}</Badge>
        </div>

        <p className="mt-2 text-sm text-slate-600 line-clamp-2 min-h-[2.5rem]">
          {project.description || 'No description provided for this project.'}
        </p>

        {/* Progress */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600">Task Progress</span>
            <span className="font-semibold text-slate-900">
              {stats.completed}/{stats.total} ({progress}%)
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-3.5">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {formatDate(project.startDate)} – {formatDate(project.deadline)}
          </span>
        </div>

        <div className="mt-3 flex items-center justify-end gap-2">
          <Link
            to={`/projects/${project._id}`}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Eye className="h-3.5 w-3.5" />
            Details
          </Link>
          <Link
            to={`/projects/${project._id}/edit`}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit
          </Link>
          <button
            type="button"
            onClick={() => onDelete(project)}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      </div>
    </Card>
  );
}
