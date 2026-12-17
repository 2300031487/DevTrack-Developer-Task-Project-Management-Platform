import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, FolderKanban } from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';
import { PROJECT_STATUS_STYLES } from '../../utils/constants';
import { formatDate } from '../../utils/formatters';

export default function RecentProjectsCard({ projects = [] }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Recent Projects</h2>
          <p className="text-xs text-slate-500">Latest repositories and initiatives</p>
        </div>
        <Link
          to="/projects"
          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
        >
          View all
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {!projects.length ? (
        <div className="mt-6 flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 py-8 text-center">
          <FolderKanban className="h-7 w-7 text-slate-400" />
          <p className="mt-2 text-sm font-medium text-slate-700">No projects yet</p>
          <p className="mt-0.5 text-xs text-slate-500">Create your first project to start tracking tasks.</p>
          <Link
            to="/projects/new"
            className="mt-3 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
          >
            Create Project
          </Link>
        </div>
      ) : (
        <div className="mt-4 divide-y divide-slate-100">
          {projects.map((project) => {
            const total = project.taskStats?.total || 0;
            const completed = project.taskStats?.completed || 0;
            const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

            return (
              <Link
                key={project._id}
                to={`/projects/${project._id}`}
                className="block py-3 transition-colors hover:bg-slate-50/70 -mx-2 px-2 rounded-lg"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-sm font-semibold text-slate-900">{project.name}</p>
                  <Badge className={PROJECT_STATUS_STYLES[project.status] || ''}>
                    {project.status}
                  </Badge>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Due {formatDate(project.deadline)}
                  </span>
                  <span>
                    {completed}/{total} tasks ({pct}%)
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </Card>
  );
}
