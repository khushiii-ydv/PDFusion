import { NavLink } from 'react-router-dom';
import { LayoutDashboard, History, X } from 'lucide-react';
import { TOOL_CATEGORIES, TOOLS } from '../../utils/toolsConfig';

function Sidebar({ isOpen, onClose }) {
  const linkClass = ({ isActive }) =>
    `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
      isActive
        ? 'bg-forest text-white font-semibold shadow-sm'
        : 'text-slate-700 hover:bg-pale-sage hover:text-forest font-medium'
    }`;

  const sidebarContent = (
    <div className="h-full flex flex-col bg-white border-r border-sage/20">
      <div className="lg:hidden flex items-center justify-between px-4 h-14 border-b border-sage/20">
        <span className="text-sm font-semibold text-forest">PDF Tools Navigation</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sidebar"
          className="p-1.5 rounded-lg text-slate-600 hover:bg-pale-sage hover:text-forest"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        <div className="space-y-1">
          <NavLink to="/dashboard" onClick={onClose} className={linkClass}>
            <LayoutDashboard className="w-4 h-4 shrink-0" />
            <span>All PDF Tools</span>
          </NavLink>
          <NavLink to="/history" onClick={onClose} className={linkClass}>
            <History className="w-4 h-4 shrink-0" />
            <span>Processing History</span>
          </NavLink>
        </div>

        {TOOL_CATEGORIES.map((category) => {
          const categoryTools = TOOLS.filter((tool) => tool.category === category.id);
          return (
            <div key={category.id}>
              <h3 className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-sage">
                {category.title}
              </h3>
              <ul className="space-y-0.5">
                {categoryTools.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <li key={tool.id}>
                      <NavLink to={tool.path} onClick={onClose} className={linkClass}>
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{tool.name}</span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0">{sidebarContent}</aside>

      {isOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}

export default Sidebar;
