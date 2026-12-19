import { CheckCircle2, Download, RotateCcw } from 'lucide-react';
import { formatFileSize } from '../../utils/formatFileSize';

function DownloadResult({
  title = 'Document ready',
  filename,
  fileSize,
  downloadUrl,
  details,
  onReset,
}) {
  return (
    <div className="rounded-2xl bg-pale-sage/70 border border-forest/25 p-6 space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-forest text-white flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          {filename && (
            <p className="text-xs text-slate-700 mt-0.5 truncate">
              {filename}
              {typeof fileSize === 'number' ? ` · ${formatFileSize(fileSize)}` : ''}
            </p>
          )}
          {details && <p className="text-xs text-forest font-medium mt-1">{details}</p>}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {downloadUrl && (
          <a
            href={downloadUrl}
            download={filename || true}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-forest text-white text-sm font-semibold hover:bg-forest/90 transition-colors shadow-sm"
          >
            <Download className="w-4 h-4" />
            Download File
          </a>
        )}
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-sage/30 text-forest text-sm font-medium hover:bg-cream transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Process another document
          </button>
        )}
      </div>
    </div>
  );
}

export default DownloadResult;
