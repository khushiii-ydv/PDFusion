import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  History as HistoryIcon,
  FileClock,
  ArrowRight,
  Download,
  Trash2,
  RefreshCw,
  LogIn,
  AlertCircle,
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Sidebar from '../components/common/Sidebar';
import Footer from '../components/common/Footer';
import ConfirmDialog from '../components/common/ConfirmDialog';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { deleteJobById, downloadJobFile, fetchJobs } from '../services/authService';
import { formatFileSize } from '../utils/formatFileSize';

const STATUS_BADGE = {
  completed: 'bg-pale-sage text-forest',
  processing: 'bg-gold/25 text-forest',
  pending: 'bg-amber-50 text-amber-800',
  failed: 'bg-red-50 text-red-700',
};

function History() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [jobToDelete, setJobToDelete] = useState(null);

  const loadJobs = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchJobs();
      setJobs(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || 'Unable to load processing history.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      loadJobs();
    }
  }, [isAuthenticated, loadJobs]);

  const handleConfirmDelete = async () => {
    if (!jobToDelete) return;
    try {
      await deleteJobById(jobToDelete.id);
      setJobs((prev) => prev.filter((item) => item.id !== jobToDelete.id));
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to delete history entry.');
    } finally {
      setJobToDelete(null);
    }
  };

  const handleDownload = async (job) => {
    try {
      await downloadJobFile(job.id, job.output_filename || 'PDFusion_output.pdf');
    } catch (err) {
      setError(err?.response?.data?.detail || 'Output file is no longer available for download.');
    }
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      <Navbar showSidebarToggle onToggleSidebar={() => setSidebarOpen(true)} />

      <div className="flex-1 flex">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <div className="flex-1 min-w-0 flex flex-col">
          <main className="flex-1 px-4 sm:px-6 lg:px-8 py-8">
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="bg-white rounded-2xl border border-sage/20 shadow-sm p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-pale-sage text-forest flex items-center justify-center shrink-0">
                    <HistoryIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold text-slate-900">Processing History</h1>
                    <p className="text-sm text-slate-600 mt-1">
                      Review past PDF operations, check job statuses, and download available outputs.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  {isAuthenticated && (
                    <button
                      type="button"
                      onClick={loadJobs}
                      disabled={loading}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-sage/30 text-forest text-xs font-semibold hover:bg-pale-sage disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                      Refresh
                    </button>
                  )}
                  <Link
                    to="/dashboard"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-forest text-white text-xs font-semibold hover:bg-forest/90 transition-colors"
                  >
                    Open Tools
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {!authLoading && !isAuthenticated ? (
                <div className="bg-white rounded-2xl border border-sage/20 shadow-sm p-10 text-center space-y-4">
                  <LogIn className="w-8 h-8 text-sage mx-auto" />
                  <h2 className="text-lg font-bold text-slate-900">Sign in to view your history</h2>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    Processing history is private to your account. Sign in or create a free account
                    to track asynchronous jobs and re-download processed files.
                  </p>
                  <div className="flex items-center justify-center gap-3 pt-1">
                    <Link
                      to="/login"
                      className="px-5 py-2.5 rounded-xl bg-forest text-white text-sm font-semibold hover:bg-forest/90"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/register"
                      className="px-5 py-2.5 rounded-xl border border-sage/30 text-forest text-sm font-semibold hover:bg-pale-sage"
                    >
                      Create Account
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-sage/20 shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-sage/20 bg-cream/70 text-[11px] font-semibold uppercase tracking-wider text-sage">
                          <th className="py-3.5 px-5">File Name</th>
                          <th className="py-3.5 px-5">Operation</th>
                          <th className="py-3.5 px-5">Date</th>
                          <th className="py-3.5 px-5">Status</th>
                          <th className="py-3.5 px-5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sage/15 text-sm">
                        {loading || authLoading ? (
                          <tr>
                            <td colSpan={5} className="py-12 px-6 text-center">
                              <LoadingSpinner label="Loading processing history..." />
                            </td>
                          </tr>
                        ) : jobs.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-12 px-6 text-center">
                              <FileClock className="w-8 h-8 text-sage mx-auto mb-2.5" />
                              <p className="text-sm font-semibold text-slate-900">
                                No processing jobs recorded yet
                              </p>
                              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                                Asynchronous PDF jobs queued under your account will appear here with
                                download and cleanup controls.
                              </p>
                            </td>
                          </tr>
                        ) : (
                          jobs.map((job) => (
                            <tr key={job.id} className="hover:bg-pale-sage/30 transition-colors">
                              <td className="py-3.5 px-5">
                                <p className="font-medium text-slate-900 truncate max-w-[240px]">
                                  {job.output_filename || job.original_filename}
                                </p>
                                {typeof job.file_size === 'number' && (
                                  <p className="text-[11px] text-slate-500">
                                    {formatFileSize(job.file_size)}
                                  </p>
                                )}
                              </td>
                              <td className="py-3.5 px-5 text-slate-700">{job.operation}</td>
                              <td className="py-3.5 px-5 text-xs text-slate-600">
                                {new Date(job.created_at).toLocaleString()}
                              </td>
                              <td className="py-3.5 px-5">
                                <span
                                  className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${
                                    STATUS_BADGE[job.status] || 'bg-cream text-slate-700'
                                  }`}
                                >
                                  {job.status}
                                </span>
                              </td>
                              <td className="py-3.5 px-5 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  {job.download_available && (
                                    <button
                                      type="button"
                                      onClick={() => handleDownload(job)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-pale-sage text-forest text-xs font-semibold hover:bg-sage/25"
                                    >
                                      <Download className="w-3.5 h-3.5" />
                                      Download
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setJobToDelete(job)}
                                    aria-label={`Delete ${job.original_filename}`}
                                    className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </main>

          <Footer />
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(jobToDelete)}
        title="Delete history entry?"
        description={`This will remove "${
          jobToDelete?.output_filename || jobToDelete?.original_filename || ''
        }" and delete any stored output file from disk.`}
        confirmLabel="Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setJobToDelete(null)}
      />
    </div>
  );
}

export default History;
