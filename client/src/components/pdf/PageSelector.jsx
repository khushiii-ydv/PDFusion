import { useEffect } from 'react';
import { AlertCircle, CheckSquare, Square } from 'lucide-react';
import LoadingSpinner from '../common/LoadingSpinner';
import PDFThumbnail from './PDFThumbnail';
import { usePDF } from '../../hooks/usePDF';

function PageSelector({
  file,
  selectedPages = [],
  onSelectionChange,
  pageRotations = {},
  helperMessage,
  onNumPagesLoaded,
}) {
  const { pdfDoc, numPages, loading, error } = usePDF(file);

  useEffect(() => {
    if (onNumPagesLoaded && numPages > 0) {
      onNumPagesLoaded(numPages);
    }
  }, [numPages, onNumPagesLoaded]);

  if (!file) {
    return (
      <div className="rounded-xl bg-cream border border-dashed border-sage/30 p-8 text-center">
        <p className="text-xs text-slate-500">
          Upload a PDF document above to view page thumbnails and select pages.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="rounded-xl bg-cream border border-sage/20 p-10 flex items-center justify-center">
        <LoadingSpinner label="Generating page thumbnails..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl bg-red-50 border border-red-200 p-4 flex items-start gap-3 text-xs text-red-700">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Unable to load pages</p>
          <p className="mt-0.5">{error}</p>
        </div>
      </div>
    );
  }

  if (!pdfDoc) return null;

  const selectedSet = new Set(selectedPages);

  const togglePage = (pageNum) => {
    const next = new Set(selectedSet);
    if (next.has(pageNum)) {
      next.delete(pageNum);
    } else {
      next.add(pageNum);
    }
    onSelectionChange(Array.from(next).sort((a, b) => a - b));
  };

  const selectAll = () => {
    onSelectionChange(Array.from({ length: numPages }, (_, i) => i + 1));
  };

  const clearSelection = () => {
    onSelectionChange([]);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-cream border border-sage/20 px-3.5 py-2.5">
        <div className="text-xs text-slate-700">
          <span className="font-bold text-forest">{selectedPages.length}</span> of{' '}
          <span className="font-semibold">{numPages}</span> pages selected
          {helperMessage && <span className="ml-2 text-slate-500">· {helperMessage}</span>}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={selectAll}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white border border-sage/25 text-forest hover:bg-pale-sage transition-colors"
          >
            <CheckSquare className="w-3.5 h-3.5" />
            Select All
          </button>
          <button
            type="button"
            onClick={clearSelection}
            disabled={selectedPages.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white border border-sage/25 text-slate-600 hover:bg-pale-sage disabled:opacity-40 transition-colors"
          >
            <Square className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[500px] overflow-y-auto p-1">
        {Array.from({ length: numPages }, (_, idx) => {
          const pageNum = idx + 1;
          const rot = pageRotations[pageNum] || 0;
          return (
            <PDFThumbnail
              key={pageNum}
              pdfDoc={pdfDoc}
              pageNumber={pageNum}
              rotation={rot}
              selectable
              selected={selectedSet.has(pageNum)}
              badge={rot ? `${rot}°` : undefined}
              onClick={() => togglePage(pageNum)}
            />
          );
        })}
      </div>
    </div>
  );
}

export default PageSelector;
