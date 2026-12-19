import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Grid,
  Maximize2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import LoadingSpinner from '../common/LoadingSpinner';
import PDFThumbnail from './PDFThumbnail';
import { usePDF } from '../../hooks/usePDF';

function PDFViewer({ file, pageRotations = {} }) {
  const { pdfDoc, numPages, loading, error } = usePDF(file);
  const [viewMode, setViewMode] = useState('single');
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [pageRendering, setPageRendering] = useState(false);
  const canvasRef = useRef(null);

  useEffect(() => {
    setCurrentPage(1);
  }, [file]);

  useEffect(() => {
    let cancelled = false;
    let renderTask = null;

    if (!pdfDoc || viewMode !== 'single') return undefined;

    const renderActivePage = async () => {
      setPageRendering(true);
      try {
        const page = await pdfDoc.getPage(currentPage);
        if (cancelled) return;

        const rotation = pageRotations[currentPage] || 0;
        const baseViewport = page.getViewport({ scale: 1, rotation });
        const targetScale = Math.min(1.5, 560 / baseViewport.width) * zoom;
        const outputScale = window.devicePixelRatio || 1;
        const viewport = page.getViewport({
          scale: targetScale * outputScale,
          rotation,
        });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        const context = canvas.getContext('2d');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(viewport.width / outputScale)}px`;
        canvas.style.height = `${Math.floor(viewport.height / outputScale)}px`;

        renderTask = page.render({ canvasContext: context, viewport });
        await renderTask.promise;
      } catch (err) {
        if (err?.name !== 'RenderingCancelledException') {
          // Handled cleanly without breaking UI
        }
      } finally {
        if (!cancelled) {
          setPageRendering(false);
        }
      }
    };

    renderActivePage();

    return () => {
      cancelled = true;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [pdfDoc, currentPage, zoom, viewMode, pageRotations]);

  if (!file) {
    return (
      <div className="rounded-xl bg-cream border border-dashed border-sage/30 p-8 text-center">
        <p className="text-xs text-slate-500">
          Upload a PDF document above to inspect pages and configure options.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="rounded-xl bg-cream border border-sage/20 p-10 flex items-center justify-center">
        <LoadingSpinner label="Rendering PDF preview..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl bg-red-50 border border-red-200 p-4 flex items-start gap-3 text-xs text-red-700">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Preview unavailable</p>
          <p className="mt-0.5">{error}</p>
        </div>
      </div>
    );
  }

  if (!pdfDoc) return null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-cream border border-sage/20 px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-forest">
          <span>
            {numPages} {numPages === 1 ? 'page' : 'pages'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {viewMode === 'single' && (
            <>
              <div className="flex items-center gap-1 border-r border-sage/20 pr-2">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
                  aria-label="Zoom out"
                  className="p-1.5 rounded-lg text-slate-600 hover:bg-pale-sage hover:text-forest"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-medium text-slate-700 w-10 text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
                  aria-label="Zoom in"
                  className="p-1.5 rounded-lg text-slate-600 hover:bg-pale-sage hover:text-forest"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1 border-r border-sage/20 pr-2">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage <= 1}
                  aria-label="Previous page"
                  className="p-1.5 rounded-lg text-slate-600 hover:bg-pale-sage hover:text-forest disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-medium text-slate-700 px-1">
                  {currentPage} / {numPages}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
                  disabled={currentPage >= numPages}
                  aria-label="Next page"
                  className="p-1.5 rounded-lg text-slate-600 hover:bg-pale-sage hover:text-forest disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setViewMode('single')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                viewMode === 'single'
                  ? 'bg-forest text-white'
                  : 'text-slate-600 hover:bg-pale-sage'
              }`}
            >
              <Maximize2 className="w-3 h-3" />
              Page
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                viewMode === 'grid'
                  ? 'bg-forest text-white'
                  : 'text-slate-600 hover:bg-pale-sage'
              }`}
            >
              <Grid className="w-3 h-3" />
              Thumbnails
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'single' ? (
        <div className="relative rounded-xl bg-cream border border-sage/20 p-4 overflow-auto flex justify-center min-h-[320px]">
          {pageRendering && (
            <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/90 border border-sage/20 text-[11px] font-medium text-forest">
              Rendering...
            </div>
          )}
          <canvas
            ref={canvasRef}
            className="block rounded-lg shadow-sm border border-sage/20 bg-white"
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[480px] overflow-y-auto p-1">
          {Array.from({ length: numPages }, (_, idx) => {
            const pageNum = idx + 1;
            const rot = pageRotations[pageNum] || 0;
            return (
              <PDFThumbnail
                key={pageNum}
                pdfDoc={pdfDoc}
                pageNumber={pageNum}
                rotation={rot}
                selected={pageNum === currentPage}
                badge={rot ? `${rot}°` : undefined}
                onClick={() => {
                  setCurrentPage(pageNum);
                  setViewMode('single');
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

export default PDFViewer;
