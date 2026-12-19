import { Link } from 'react-router-dom';
import { Clock, ArrowRight, FileCheck2 } from 'lucide-react';

function RecentFiles({ items = [] }) {
  return (
    <section className="rounded-2xl bg-white border border-sage/20 p-6 shadow-sm">
      <div className="flex items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-pale-sage text-forest flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Recent Processing History</h2>
            <p className="text-xs text-slate-500">
              Your recent conversions and processed PDFs appear here.
            </p>
          </div>
        </div>
        <Link
          to="/history"
          className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline"
        >
          View all
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl bg-cream border border-dashed border-sage/30 p-6 text-center">
          <FileCheck2 className="w-7 h-7 text-sage mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-800">No processed documents yet</p>
          <p className="text-xs text-slate-500 mt-1">
            History tracking connects to the backend job queue in Phase 7.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-sage/15">
          {items.map((item) => (
            <li key={item.id} className="py-3 flex items-center justify-between gap-4 text-sm">
              <div className="min-w-0">
                <p className="font-medium text-slate-900 truncate">{item.filename}</p>
                <p className="text-xs text-slate-500">{item.operation}</p>
              </div>
              <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-pale-sage text-forest">
                {item.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default RecentFiles;
