import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, Plus, RotateCcw, Search } from 'lucide-react';
import taskService from '../services/taskService';
import projectService from '../services/projectService';
import useToast from '../hooks/useToast';
import useDebounce from '../hooks/useDebounce';
import TaskList from '../components/tasks/TaskList';
import Spinner from '../components/common/Spinner';
import EmptyState from '../components/common/EmptyState';
import ConfirmModal from '../components/common/ConfirmModal';
import { TASK_PRIORITIES, TASK_STATUSES } from '../utils/constants';
import { getErrorMessage } from '../utils/formatters';

export default function TasksPage() {
  const toast = useToast();

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [projectFilter, setProjectFilter] = useState('All');
  const [sortBy, setSortBy] = useState('dueDate_asc');
  const [updatingTaskId, setUpdatingTaskId] = useState(null);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    projectService
      .getProjects({ limit: 100 })
      .then((data) => setProjects(data.projects || []))
      .catch(() => {});
  }, []);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const data = await taskService.getTasks({
        search: debouncedSearch || undefined,
        status: statusFilter !== 'All' ? statusFilter : undefined,
        priority: priorityFilter !== 'All' ? priorityFilter : undefined,
        project: projectFilter !== 'All' ? projectFilter : undefined,
        sort: sortBy,
        limit: 50,
      });
      setTasks(data.tasks || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load tasks'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, priorityFilter, projectFilter, sortBy, toast]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleStatusChange = async (taskId, nextStatus) => {
    setUpdatingTaskId(taskId);
    try {
      const updated = await taskService.updateTask(taskId, { status: nextStatus });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? updated : t)));
      toast.success(`Task status updated to ${nextStatus}`);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update task status'));
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!taskToDelete) return;
    setDeleting(true);
    try {
      await taskService.deleteTask(taskToDelete._id);
      toast.success(`Deleted "${taskToDelete.title}"`);
      setTasks((prev) => prev.filter((t) => t._id !== taskToDelete._id));
      setTaskToDelete(null);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete task'));
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters =
    Boolean(search) ||
    statusFilter !== 'All' ||
    priorityFilter !== 'All' ||
    projectFilter !== 'All' ||
    sortBy !== 'dueDate_asc';

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setPriorityFilter('All');
    setProjectFilter('All');
    setSortBy('dueDate_asc');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Tasks</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Search, filter, prioritize, and update your daily engineering tasks.
          </p>
        </div>

        <Link
          to="/tasks/new"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          New Task
        </Link>
      </div>

      {/* Search & Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search tasks by title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="All">All Statuses</option>
          {TASK_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="All">All Priorities</option>
          {TASK_PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {priority}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by project"
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="All">All Projects</option>
          {projects.map((proj) => (
            <option key={proj._id} value={proj._id}>
              {proj.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort tasks by due date"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="dueDate_asc">Due Date (Earliest)</option>
          <option value="dueDate_desc">Due Date (Latest)</option>
          <option value="newest">Recently Created</option>
        </select>
      </div>

      {hasActiveFilters && (
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Showing {tasks.length} filtered task(s)</span>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:text-indigo-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset filters
          </button>
        </div>
      )}

      {/* Task List */}
      {loading ? (
        <Spinner label="Loading tasks..." />
      ) : !tasks.length ? (
        <EmptyState
          icon={CheckSquare}
          title={hasActiveFilters ? 'No matching tasks found' : 'No tasks yet'}
          description={
            hasActiveFilters
              ? 'Try adjusting your search query or filter selections.'
              : 'Create a task and link it to one of your projects to begin tracking.'
          }
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Clear Filters
              </button>
            ) : (
              <Link
                to="/tasks/new"
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Create Task
              </Link>
            )
          }
        />
      ) : (
        <TaskList
          tasks={tasks}
          updatingTaskId={updatingTaskId}
          onStatusChange={handleStatusChange}
          onDelete={(task) => setTaskToDelete(task)}
        />
      )}

      <ConfirmModal
        isOpen={Boolean(taskToDelete)}
        title="Delete Task"
        message={`Are you sure you want to delete "${taskToDelete?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Task"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setTaskToDelete(null)}
      />
    </div>
  );
}
