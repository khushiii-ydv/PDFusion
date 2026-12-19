import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';

function PDFThumbnail({
  pdfDoc,
  pageNumber,
  width = 140,
  rotation = 0,
  selected = false,
  selectable = false,
  badge,
  onClick,
}) {
  const canvasRef = useRef(null);
  const [rendering, setRendering] = useState(true);
  const [renderError, setRenderError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let renderTask = null;

    if (!pdfDoc || !pageNumber) return undefined;

    const renderPage = async () => {
      setRendering(true);
      setRenderError(false);

      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1, rotation });
        const scale = width / baseViewport.width;
        const outputScale = window.devicePixelRatio || 1;
        const viewport = page.getViewport({ scale: scale * outputScale, rotation });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        const context = canvas.getContext('2d');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(viewport.width / outputScale)}px`;
        canvas.style.height = `${Math.floor(viewport.height / outputScale)}px`;

        renderTask = page.render({
          canvasContext: context,
          viewport,
        });

        await renderTask.promise;
        if (!cancelled) {
          setRendering(false);
        }
      } catch (err) {
        if (!cancelled && err?.name !== 'RenderingCancelledException') {
          setRenderError(true);
          setRendering(false);
        }
      }
    };

    renderPage();

    return () => {
      cancelled = true;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [pdfDoc, pageNumber, width, rotation]);

  const Wrapper = selectable || onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={Wrapper === 'button' ? 'button' : undefined}
      onClick={onClick}
      className={`group relative flex flex-col items-center rounded-xl border p-2.5 transition-all text-left ${
        selected
          ? 'border-forest bg-pale-sage ring-2 ring-forest/30 shadow-sm'
          : 'border-sage/25 bg-white hover:border-forest/50 hover:bg-pale-sage/40'
      }`}
    >
      {selectable && (
        <span
          className={`absolute top-3.5 right-3.5 z-10 w-5 h-5 rounded-full flex items-center justify-center border text-white transition-colors ${
            selected
              ? 'bg-forest border-forest'
              : 'bg-white/90 border-sage/50 text-transparent group-hover:border-forest'
          }`}
        >
          <Check className="w-3 h-3" />
        </span>
      )}

      <div className="relative flex items-center justify-center min-h-[120px] w-full overflow-hidden rounded-lg bg-cream border border-sage/15">
        {rendering && !renderError && (
          <div className="absolute inset-0 flex items-center justify-center bg-cream/80 text-[11px] text-slate-500">
            Loading...
          </div>
        )}
        {renderError ? (
          <div className="p-4 text-center text-[11px] text-red-600">Preview error</div>
        ) : (
          <canvas ref={canvasRef} className="block max-w-full h-auto" />
        )}
      </div>

      <div className="mt-2 w-full flex items-center justify-between gap-2 px-0.5">
        <span className="text-xs font-semibold text-slate-700">Page {pageNumber}</span>
        {badge && (
          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-gold/25 text-forest">
            {badge}
          </span>
        )}
      </div>
    </Wrapper>
  );
}

export default PDFThumbnail;
