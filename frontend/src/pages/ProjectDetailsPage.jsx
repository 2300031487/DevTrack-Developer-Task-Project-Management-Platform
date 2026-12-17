import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckSquare,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import projectService from '../services/projectService';
import taskService from '../services/taskService';
import useToast from '../hooks/useToast';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import Card from '../components/common/Card';
import Spinner from '../components/common/Spinner';
import EmptyState from '../components/common/EmptyState';
import ConfirmModal from '../components/common/ConfirmModal';
import TaskList from '../components/tasks/TaskList';
import { PROJECT_STATUS_STYLES } from '../utils/constants';
import { formatDate, getErrorMessage } from '../utils/formatters';

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingTaskId, setUpdatingTaskId] = useState(null);
  const [showDeleteProjectModal, setShowDeleteProjectModal] = useState(false);
  const [deletingProject, setDeletingProject] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deletingTask, setDeletingTask] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    try {
      const data = await projectService.getProjectById(id);
      setProject(data.project);
      setTasks(data.tasks || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load project details'));
      navigate('/projects', { replace: true });
    } finally {
      setLoading(false);
    }
  }, [id, navigate, toast]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleStatusChange = async (taskId, nextStatus) => {
    setUpdatingTaskId(taskId);
    try {
      const updated = await taskService.updateTask(taskId, { status: nextStatus });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? updated : t)));
      toast.success(`Task marked as ${nextStatus}`);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update task status'));
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleDeleteProject = async () => {
    setDeletingProject(true);
    try {
      await projectService.deleteProject(id);
      toast.success('Project and associated tasks deleted');
      navigate('/projects', { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete project'));
    } finally {
      setDeletingProject(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!taskToDelete) return;
    setDeletingTask(true);
    try {
      await taskService.deleteTask(taskToDelete._id);
      setTasks((prev) => prev.filter((t) => t._id !== taskToDelete._id));
      toast.success('Task deleted');
      setTaskToDelete(null);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete task'));
    } finally {
      setDeletingTask(false);
    }
  };

  if (loading) {
    return <Spinner label="Loading project details..." />;
  }

  if (!project) return null;

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const inProgressTasks = tasks.filter((t) => t.status === 'In Progress').length;
  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>
      </div>

      {/* Project Overview Card */}
      <Card className="p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-bold text-slate-900">{project.name}</h2>
              <Badge className={PROJECT_STATUS_STYLES[project.status] || ''}>
                {project.status}
              </Badge>
            </div>
            <p className="max-w-3xl text-sm text-slate-600">
              {project.description || 'No description provided for this project.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to={`/projects/${id}/edit`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Edit3 className="h-4 w-4" />
              Edit Project
            </Link>
            <Button variant="danger" onClick={() => setShowDeleteProjectModal(true)}>
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Start Date</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Calendar className="h-4 w-4 text-slate-400" />
              {formatDate(project.startDate)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Deadline</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Calendar className="h-4 w-4 text-slate-400" />
              {formatDate(project.deadline)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Created</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {formatDate(project.createdAt)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Completion ({completedTasks}/{totalTasks})
            </p>
            <div className="mt-2 flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-indigo-600" style={{ width: `${progress}%` }} />
              </div>
              <span className="text-xs font-bold text-slate-900">{progress}%</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Project Tasks Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Project Tasks ({totalTasks})</h3>
          <p className="text-xs text-slate-500">
            {completedTasks} completed, {inProgressTasks} in progress
          </p>
        </div>

        <Link
          to={`/tasks/new?projectId=${id}`}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Task to Project
        </Link>
      </div>

      {/* Tasks List */}
      {!tasks.length ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks in this project yet"
          description="Create your first task and assign it to this project."
          action={
            <Link
              to={`/tasks/new?projectId=${id}`}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Create Task
            </Link>
          }
        />
      ) : (
        <TaskList
          tasks={tasks}
          showProjectColumn={false}
          updatingTaskId={updatingTaskId}
          onStatusChange={handleStatusChange}
          onDelete={(task) => setTaskToDelete(task)}
        />
      )}

      <ConfirmModal
        isOpen={showDeleteProjectModal}
        title="Delete Project"
        message={`Are you sure you want to delete "${project.name}"? All ${totalTasks} task(s) inside this project will also be permanently deleted.`}
        confirmLabel="Delete Project"
        loading={deletingProject}
        onConfirm={handleDeleteProject}
        onCancel={() => setShowDeleteProjectModal(false)}
      />

      <ConfirmModal
        isOpen={Boolean(taskToDelete)}
        title="Delete Task"
        message={`Are you sure you want to delete "${taskToDelete?.title}"?`}
        confirmLabel="Delete Task"
        loading={deletingTask}
        onConfirm={handleDeleteTask}
        onCancel={() => setTaskToDelete(null)}
      />
    </div>
  );
}
