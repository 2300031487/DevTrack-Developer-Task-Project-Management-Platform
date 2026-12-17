import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  FolderKanban,
  FolderPlus,
  ListTodo,
  Loader,
  Plus,
} from 'lucide-react';
import dashboardService from '../services/dashboardService';
import { useAuth } from '../context/AuthContext';
import useToast from '../hooks/useToast';
import Spinner from '../components/common/Spinner';
import StatCard from '../components/dashboard/StatCard';
import StatusDistributionCard from '../components/dashboard/StatusDistributionCard';
import RecentProjectsCard from '../components/dashboard/RecentProjectsCard';
import RecentTasksCard from '../components/dashboard/RecentTasksCard';
import { getErrorMessage } from '../utils/formatters';

export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadStats = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await dashboardService.getStats();
        if (isMounted) setStats(data);
      } catch (err) {
        const message = getErrorMessage(err, 'Failed to load dashboard metrics');
        if (isMounted) setError(message);
        toast.error(message);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadStats();
    return () => {
      isMounted = false;
    };
  }, [toast]);

  if (loading) {
    return <Spinner label="Loading workspace overview..." />;
  }

  if (error && !stats) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center">
        <p className="text-sm font-medium text-rose-700">{error}</p>
      </div>
    );
  }

  const summary = stats?.summary || {
    totalProjects: 0,
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    inProgressTasks: 0,
    completionPercentage: 0,
    overdueTasks: 0,
  };

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Welcome back, {user?.name?.split(' ')[0] || 'Developer'}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Here is the live overview of your projects and development tasks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/projects/new"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <FolderPlus className="h-4 w-4" />
            New Project
          </Link>
          <Link
            to="/tasks/new"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            New Task
          </Link>
        </div>
      </div>

      {/* KPI Metric Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          title="Total Projects"
          value={summary.totalProjects}
          subtitle="Active & archived"
          icon={FolderKanban}
          accent="indigo"
        />
        <StatCard
          title="Total Tasks"
          value={summary.totalTasks}
          subtitle={summary.overdueTasks > 0 ? `${summary.overdueTasks} overdue` : 'On schedule'}
          icon={ListTodo}
          accent="slate"
        />
        <StatCard
          title="Completed"
          value={summary.completedTasks}
          subtitle="Finished tasks"
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="In Progress"
          value={summary.inProgressTasks}
          subtitle="Currently active"
          icon={Loader}
          accent="blue"
        />
        <StatCard
          title="Pending (Todo)"
          value={summary.pendingTasks}
          subtitle="Queued work"
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Completion"
          value={`${summary.completionPercentage}%`}
          subtitle="Overall task rate"
          icon={CheckCircle2}
          accent="indigo"
        />
      </div>

      {/* Distribution + Recent Projects */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <StatusDistributionCard
            taskStatusDistribution={stats?.taskStatusDistribution}
            taskPriorityDistribution={stats?.taskPriorityDistribution}
            totalTasks={summary.totalTasks}
            completionPercentage={summary.completionPercentage}
          />
        </div>
        <div className="lg:col-span-7">
          <RecentProjectsCard projects={stats?.recentProjects} />
        </div>
      </div>

      {/* Recent Tasks Table */}
      <RecentTasksCard tasks={stats?.recentTasks} />
    </div>
  );
}
