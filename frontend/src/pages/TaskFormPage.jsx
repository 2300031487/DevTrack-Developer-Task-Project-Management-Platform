import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, FolderPlus } from 'lucide-react';
import taskService from '../services/taskService';
import projectService from '../services/projectService';
import useToast from '../hooks/useToast';
import Button from '../components/common/Button';
import Card from '../components/common/Card';
import Spinner from '../components/common/Spinner';
import EmptyState from '../components/common/EmptyState';
import { Input, Select, Textarea } from '../components/common/FormFields';
import { TASK_PRIORITIES, TASK_STATUSES } from '../utils/constants';
import { getErrorMessage, toInputDate } from '../utils/formatters';

export default function TaskFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const [searchParams] = useSearchParams();
  const preselectedProjectId = searchParams.get('projectId') || '';

  const navigate = useNavigate();
  const toast = useToast();

  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    project: preselectedProjectId,
    priority: 'Medium',
    status: 'Todo',
    dueDate: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        const projectsData = await projectService.getProjects({ limit: 100 });
        const userProjects = projectsData.projects || [];

        if (!isMounted) return;
        setProjects(userProjects);

        if (isEdit) {
          const task = await taskService.getTaskById(id);
          if (!isMounted) return;
          setForm({
            title: task.title || '',
            description: task.description || '',
            project: task.project?._id || task.project || '',
            priority: task.priority || 'Medium',
            status: task.status || 'Todo',
            dueDate: toInputDate(task.dueDate),
          });
        } else if (!preselectedProjectId && userProjects.length > 0) {
          setForm((prev) => ({ ...prev, project: userProjects[0]._id }));
        }
      } catch (error) {
        toast.error(getErrorMessage(error, 'Failed to load form data'));
        navigate('/tasks', { replace: true });
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadData();
    return () => {
      isMounted = false;
    };
  }, [id, isEdit, preselectedProjectId, navigate, toast]);

  const validate = () => {
    const nextErrors = {};
    if (!form.title.trim() || form.title.trim().length < 2) {
      nextErrors.title = 'Task title must be at least 2 characters';
    }
    if (!form.project) {
      nextErrors.project = 'Please select a project';
    }
    if (!form.dueDate) {
      nextErrors.dueDate = 'Due date is required';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        project: form.project,
        priority: form.priority,
        status: form.status,
        dueDate: form.dueDate,
      };

      if (isEdit) {
        await taskService.updateTask(id, payload);
        toast.success('Task updated successfully');
      } else {
        await taskService.createTask(payload);
        toast.success('Task created successfully');
      }

      if (preselectedProjectId) {
        navigate(`/projects/${preselectedProjectId}`);
      } else {
        navigate('/tasks');
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to save task'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <Spinner label="Loading task form..." />;
  }

  if (!isEdit && projects.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <EmptyState
          icon={FolderPlus}
          title="Create a project first"
          description="Every task in DevTrack belongs to a project. Create a project before adding your first task."
          action={
            <Link
              to="/projects/new"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <FolderPlus className="h-4 w-4" />
              Create Project
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <Link
          to={preselectedProjectId ? `/projects/${preselectedProjectId}` : '/tasks'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
        <h2 className="mt-2 text-xl font-bold text-slate-900">
          {isEdit ? 'Edit Task' : 'Create New Task'}
        </h2>
        <p className="mt-0.5 text-sm text-slate-500">
          {isEdit
            ? 'Update task details, priority, status, or due date.'
            : 'Assign a new task to one of your projects.'}
        </p>
      </div>

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <Input
            label="Task title"
            name="title"
            placeholder="e.g. Configure JWT refresh middleware"
            value={form.title}
            onChange={handleChange}
            error={errors.title}
            required
          />

          <Textarea
            label="Description"
            name="description"
            placeholder="Add acceptance criteria, technical notes, or links..."
            value={form.description}
            onChange={handleChange}
            rows={4}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Project"
              name="project"
              value={form.project}
              onChange={handleChange}
              error={errors.project}
              required
            >
              <option value="">Select a project</option>
              {projects.map((proj) => (
                <option key={proj._id} value={proj._id}>
                  {proj.name}
                </option>
              ))}
            </Select>

            <Input
              label="Due date"
              name="dueDate"
              type="date"
              value={form.dueDate}
              onChange={handleChange}
              error={errors.dueDate}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Priority"
              name="priority"
              value={form.priority}
              onChange={handleChange}
              options={TASK_PRIORITIES}
            />

            <Select
              label="Status"
              name="status"
              value={form.status}
              onChange={handleChange}
              options={TASK_STATUSES}
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <Link
              to={preselectedProjectId ? `/projects/${preselectedProjectId}` : '/tasks'}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <Button type="submit" loading={submitting}>
              {isEdit ? 'Save Changes' : 'Create Task'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
