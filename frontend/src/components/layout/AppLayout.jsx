import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

const getPageTitle = (pathname) => {
  if (pathname === '/dashboard' || pathname === '/') return 'Dashboard';
  if (pathname === '/projects/new') return 'Create Project';
  if (pathname.startsWith('/projects/') && pathname.endsWith('/edit')) return 'Edit Project';
  if (pathname.startsWith('/projects/')) return 'Project Details';
  if (pathname === '/projects') return 'Projects';
  if (pathname === '/tasks/new') return 'Create Task';
  if (pathname.startsWith('/tasks/') && pathname.endsWith('/edit')) return 'Edit Task';
  if (pathname === '/tasks') return 'Tasks';
  if (pathname === '/settings') return 'Account Settings';
  return 'DevTrack';
};

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const title = getPageTitle(pathname);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar onOpenSidebar={() => setSidebarOpen(true)} title={title} />

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
