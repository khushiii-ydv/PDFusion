import { useState } from 'react';
import { Link } from 'react-router-dom';
import { History as HistoryIcon, FileClock, ArrowRight } from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Sidebar from '../components/common/Sidebar';
import Footer from '../components/common/Footer';

function History() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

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
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-forest text-white text-xs font-semibold hover:bg-forest/90 transition-colors self-start sm:self-auto"
                >
                  Open Tools
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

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
                    <tbody>
                      <tr>
                        <td colSpan={5} className="py-12 px-6 text-center">
                          <FileClock className="w-8 h-8 text-sage mx-auto mb-2.5" />
                          <p className="text-sm font-semibold text-slate-900">
                            No processing jobs recorded yet
                          </p>
                          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                            Persistent job history, downloads, and record deletion will connect to
                            PostgreSQL and FastAPI (<code className="text-forest">GET /api/jobs</code>) in
                            Phase 7.
                          </p>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </main>

          <Footer />
        </div>
      </div>
    </div>
  );
}

export default History;
