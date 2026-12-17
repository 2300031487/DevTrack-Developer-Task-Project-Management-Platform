import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, FolderPlus, Search } from 'lucide-react';
import projectService from '../services/projectService';
import useToast from '../hooks/useToast';
import useDebounce from '../hooks/useDebounce';
import ProjectCard from '../components/projects/ProjectCard';
import Spinner from '../components/common/Spinner';
import EmptyState from '../components/common/EmptyState';
import ConfirmModal from '../components/common/ConfirmModal';
import { PROJECT_STATUSES } from '../utils/constants';
import { getErrorMessage } from '../utils/formatters';

export default function ProjectsPage() {
  const toast = useToast();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const data = await projectService.getProjects({
        search: debouncedSearch || undefined,
        status: statusFilter !== 'All' ? statusFilter : undefined,
        sort: sortBy,
        limit: 50,
      });
      setProjects(data.projects || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load projects'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, sortBy, toast]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleConfirmDelete = async () => {
    if (!projectToDelete) return;
    setDeleting(true);
    try {
      await projectService.deleteProject(projectToDelete._id);
      toast.success(`Deleted "${projectToDelete.name}" and its tasks`);
      setProjects((prev) => prev.filter((p) => p._id !== projectToDelete._id));
      setProjectToDelete(null);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete project'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Projects</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Organize your engineering initiatives, timelines, and deliverables.
          </p>
        </div>

        <Link
          to="/projects/new"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
        >
          <FolderPlus className="h-4 w-4" />
          New Project
        </Link>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search projects by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by project status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            {PROJECT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort projects"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="newest">Newest First</option>
            <option value="deadline">Deadline (Earliest)</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <Spinner label="Loading projects..." />
      ) : !projects.length ? (
        <EmptyState
          icon={FolderKanban}
          title={search || statusFilter !== 'All' ? 'No matching projects' : 'No projects created yet'}
          description={
            search || statusFilter !== 'All'
              ? 'Try clearing your search or status filter.'
              : 'Create your first project to organize tasks and monitor milestones.'
          }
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
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard
              key={project._id}
              project={project}
              onDelete={(proj) => setProjectToDelete(proj)}
            />
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(projectToDelete)}
        title="Delete Project"
        message={`Are you sure you want to delete "${projectToDelete?.name}"? All tasks assigned to this project will also be permanently deleted.`}
        confirmLabel="Delete Project"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setProjectToDelete(null)}
      />
    </div>
  );
}
