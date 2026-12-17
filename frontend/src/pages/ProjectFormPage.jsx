import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import projectService from '../services/projectService';
import useToast from '../hooks/useToast';
import Button from '../components/common/Button';
import Card from '../components/common/Card';
import Spinner from '../components/common/Spinner';
import { Input, Select, Textarea } from '../components/common/FormFields';
import { PROJECT_STATUSES } from '../utils/constants';
import { getErrorMessage, toInputDate } from '../utils/formatters';

export default function ProjectFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    name: '',
    description: '',
    startDate: toInputDate(new Date()),
    deadline: '',
    status: 'Planning',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    let isMounted = true;

    const loadProject = async () => {
      try {
        const data = await projectService.getProjectById(id);
        const project = data.project;
        if (isMounted) {
          setForm({
            name: project.name || '',
            description: project.description || '',
            startDate: toInputDate(project.startDate),
            deadline: toInputDate(project.deadline),
            status: project.status || 'Planning',
          });
        }
      } catch (error) {
        toast.error(getErrorMessage(error, 'Failed to load project details'));
        navigate('/projects', { replace: true });
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadProject();
    return () => {
      isMounted = false;
    };
  }, [id, isEdit, navigate, toast]);

  const validate = () => {
    const nextErrors = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      nextErrors.name = 'Project name must be at least 2 characters';
    }
    if (!form.startDate) {
      nextErrors.startDate = 'Start date is required';
    }
    if (!form.deadline) {
      nextErrors.deadline = 'Deadline is required';
    } else if (form.startDate && form.deadline < form.startDate) {
      nextErrors.deadline = 'Deadline must be on or after the start date';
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
        name: form.name.trim(),
        description: form.description.trim(),
        startDate: form.startDate,
        deadline: form.deadline,
        status: form.status,
      };

      if (isEdit) {
        await projectService.updateProject(id, payload);
        toast.success('Project updated successfully');
        navigate(`/projects/${id}`);
      } else {
        const created = await projectService.createProject(payload);
        toast.success('Project created successfully');
        navigate(`/projects/${created._id}`);
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to save project'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <Spinner label="Loading project..." />;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <Link
          to={isEdit ? `/projects/${id}` : '/projects'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
        <h2 className="mt-2 text-xl font-bold text-slate-900">
          {isEdit ? 'Edit Project' : 'Create New Project'}
        </h2>
        <p className="mt-0.5 text-sm text-slate-500">
          {isEdit
            ? 'Update your project scope, status, and timeline.'
            : 'Define your project timeline and status to start adding tasks.'}
        </p>
      </div>

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <Input
            label="Project name"
            name="name"
            placeholder="e.g. Cloud Telemetry Microservice"
            value={form.name}
            onChange={handleChange}
            error={errors.name}
            required
          />

          <Textarea
            label="Description"
            name="description"
            placeholder="Describe the project goals, stack, or key deliverables..."
            value={form.description}
            onChange={handleChange}
            rows={4}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Start date"
              name="startDate"
              type="date"
              value={form.startDate}
              onChange={handleChange}
              error={errors.startDate}
              required
            />

            <Input
              label="Deadline"
              name="deadline"
              type="date"
              value={form.deadline}
              onChange={handleChange}
              error={errors.deadline}
              required
            />
          </div>

          <Select
            label="Status"
            name="status"
            value={form.status}
            onChange={handleChange}
            options={PROJECT_STATUSES}
          />

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <Link
              to={isEdit ? `/projects/${id}` : '/projects'}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <Button type="submit" loading={submitting}>
              {isEdit ? 'Save Changes' : 'Create Project'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
