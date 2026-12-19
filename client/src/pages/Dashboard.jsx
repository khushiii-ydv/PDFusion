import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, X, UserCircle2, Sparkles } from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Sidebar from '../components/common/Sidebar';
import Footer from '../components/common/Footer';
import FileUploader from '../components/common/FileUploader';
import CategorySection from '../components/dashboard/CategorySection';
import RecentFiles from '../components/dashboard/RecentFiles';
import { useAuth } from '../context/AuthContext';
import { fetchJobs } from '../services/authService';
import { TOOL_CATEGORIES, TOOLS } from '../utils/toolsConfig';

function Dashboard() {
  const { user, isAuthenticated, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [quickFiles, setQuickFiles] = useState([]);
  const [recentJobs, setRecentJobs] = useState([]);

  useEffect(() => {
    let cancelled = false;
    if (!isAuthenticated) {
      setRecentJobs([]);
      return undefined;
    }

    fetchJobs()
      .then((jobs) => {
        if (!cancelled && Array.isArray(jobs)) {
          setRecentJobs(jobs.slice(0, 5));
        }
      })
      .catch(() => {
        if (!cancelled) setRecentJobs([]);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const filteredTools = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return TOOLS.filter((tool) => {
      const matchesCategory = activeCategory === 'all' || tool.category === activeCategory;
      const matchesSearch =
        !query ||
        tool.name.toLowerCase().includes(query) ||
        tool.description.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, activeCategory]);

  const suggestedTools = useMemo(() => {
    if (quickFiles.length === 0) return [];
    const name = quickFiles[0].name.toLowerCase();
    if (name.endsWith('.jpg') || name.endsWith('.jpeg') || name.endsWith('.png')) {
      return TOOLS.filter((t) => t.id === 'images-to-pdf');
    }
    if (name.endsWith('.docx') || name.endsWith('.txt')) {
      return TOOLS.filter((t) => t.id === 'word-to-pdf');
    }
    if (name.endsWith('.html') || name.endsWith('.htm') || name.endsWith('.md')) {
      return TOOLS.filter((t) => t.id === 'html-to-pdf');
    }
    return TOOLS.filter((t) => t.accept.includes('.pdf'));
  }, [quickFiles]);

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      <Navbar showSidebarToggle onToggleSidebar={() => setSidebarOpen(true)} />

      <div className="flex-1 flex">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <div className="flex-1 min-w-0 flex flex-col">
          <main className="flex-1 px-4 sm:px-6 lg:px-8 py-8">
            <div className="max-w-6xl mx-auto space-y-8">
              <section className="rounded-2xl bg-white border border-sage/20 shadow-sm p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-pale-sage text-forest">
                    <Sparkles className="w-3.5 h-3.5" />
                    Centralized PDF Workspace
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
                    {isAuthenticated ? `Welcome back, ${user.name}` : 'Welcome to PDFusion Dashboard'}
                  </h1>
                  <p className="text-sm text-slate-600 max-w-2xl">
                    Choose a PDF tool below, search by operation, or drop a document to jump straight
                    into the right workflow.
                  </p>
                </div>

                <div className="flex items-center gap-3 rounded-xl bg-cream border border-sage/20 px-4 py-3 shrink-0">
                  <UserCircle2 className="w-9 h-9 text-forest shrink-0" />
                  {isAuthenticated ? (
                    <div className="text-xs">
                      <p className="font-semibold text-slate-900">{user.name}</p>
                      <p className="text-slate-500">{user.email}</p>
                      <button
                        type="button"
                        onClick={logout}
                        className="mt-1 text-forest font-medium hover:underline"
                      >
                        Logout
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs">
                      <p className="font-semibold text-slate-900">Guest Workspace</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Link to="/login" className="text-forest font-medium hover:underline">
                          Sign in
                        </Link>
                        <span className="text-slate-400">·</span>
                        <Link to="/register" className="text-forest font-medium hover:underline">
                          Create account
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              <section className="rounded-2xl bg-white border border-sage/20 shadow-sm p-6 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Quick File Upload</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Drop a PDF, image, Word, text, HTML, or Markdown file to see compatible tools.
                  </p>
                </div>

                <FileUploader
                  files={quickFiles}
                  onFilesChange={setQuickFiles}
                  accept=".pdf,.jpg,.jpeg,.png,.docx,.txt,.html,.htm,.md"
                  multiple={false}
                  title="Drop a file here to pick a matching PDF tool"
                  helperText="Supports PDF, JPG, PNG, DOCX, TXT, HTML, and Markdown (up to 50 MB)"
                />

                {quickFiles.length > 0 && suggestedTools.length > 0 && (
                  <div className="rounded-xl bg-pale-sage/70 border border-sage/25 p-4 space-y-2.5">
                    <p className="text-xs font-semibold text-forest">
                      Compatible tools for &ldquo;{quickFiles[0].name}&rdquo;:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {suggestedTools.map((tool) => (
                        <Link
                          key={tool.id}
                          to={tool.path}
                          className="text-xs font-medium px-3 py-1.5 rounded-lg bg-white border border-sage/30 text-forest hover:bg-forest hover:text-white transition-colors"
                        >
                          {tool.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              <section className="space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-sage absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search PDF tools (e.g. merge, compress, watermark)..."
                      className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white border border-sage/30 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveCategory('all')}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                        activeCategory === 'all'
                          ? 'bg-forest text-white'
                          : 'bg-white border border-sage/25 text-slate-700 hover:bg-pale-sage'
                      }`}
                    >
                      All Tools ({TOOLS.length})
                    </button>
                    {TOOL_CATEGORIES.map((category) => (
                      <button
                        key={category.id}
                        type="button"
                        onClick={() => setActiveCategory(category.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                          activeCategory === category.id
                            ? 'bg-forest text-white'
                            : 'bg-white border border-sage/25 text-slate-700 hover:bg-pale-sage'
                        }`}
                      >
                        {category.title}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredTools.length === 0 ? (
                  <div className="rounded-2xl bg-white border border-sage/20 p-10 text-center space-y-2">
                    <p className="text-base font-semibold text-slate-900">No matching tools found</p>
                    <p className="text-sm text-slate-500">
                      Try clearing your search query or selecting &ldquo;All Tools&rdquo;.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setActiveCategory('all');
                      }}
                      className="mt-2 inline-flex px-4 py-2 rounded-xl bg-pale-sage text-forest text-xs font-semibold hover:bg-sage/25"
                    >
                      Reset filters
                    </button>
                  </div>
                ) : (
                  <div className="space-y-10 pt-2">
                    {TOOL_CATEGORIES.map((category) => (
                      <CategorySection
                        key={category.id}
                        category={category}
                        tools={filteredTools.filter((t) => t.category === category.id)}
                      />
                    ))}
                  </div>
                )}
              </section>

              <RecentFiles items={recentJobs} isAuthenticated={isAuthenticated} />
            </div>
          </main>

          <Footer />
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
