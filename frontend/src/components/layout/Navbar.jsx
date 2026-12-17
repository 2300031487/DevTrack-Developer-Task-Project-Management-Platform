import { Link } from 'react-router-dom';
import { FolderPlus, Menu, Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../utils/formatters';

export default function Navbar({ onOpenSidebar, title }) {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-semibold text-slate-900 sm:text-xl">{title}</h1>
      </div>

      <div className="flex items-center gap-2.5">
        <Link
          to="/projects/new"
          className="hidden items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 sm:inline-flex"
        >
          <FolderPlus className="h-3.5 w-3.5" />
          <span>New Project</span>
        </Link>

        <Link
          to="/tasks/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Task</span>
        </Link>

        <Link
          to="/settings"
          title="Account Settings"
          className="ml-1 flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white transition-opacity hover:opacity-90"
        >
          {getInitials(user?.name)}
        </Link>
      </div>
    </header>
  );
}
