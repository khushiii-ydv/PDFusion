import { useEffect, useRef, useState } from 'react';
import { Eraser, ChevronLeft, ChevronRight, Move } from 'lucide-react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import { usePDF } from '../hooks/usePDF';
import { parseApiError, signPdf } from '../services/pdfService';
import { getToolById } from '../utils/toolsConfig';

function renderTypedSignatureToBlob(text) {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = 520;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#1f2e25';
    ctx.font = 'italic 54px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.trim() || 'Signature', canvas.width / 2, canvas.height / 2);
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

function SignPDF() {
  const tool = getToolById('sign');
  const [files, setFiles] = useState([]);
  const [signMode, setSignMode] = useState('type');
  const [typedName, setTypedName] = useState('Alex Morgan');
  const [uploadedSig, setUploadedSig] = useState(null);
  const [sigPreviewUrl, setSigPreviewUrl] = useState('');
  const [hasDrawn, setHasDrawn] = useState(false);

  const [pageNumber, setPageNumber] = useState(1);
  const [sigBox, setSigBox] = useState({ x: 0.6, y: 0.78, w: 0.25, h: 0.09 });
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const drawCanvasRef = useRef(null);
  const drawingRef = useRef(false);
  const previewCanvasRef = useRef(null);
  const previewContainerRef = useRef(null);
  const dragStateRef = useRef(null);

  const { pdfDoc, numPages, loading: pdfLoading, error: pdfError } = usePDF(files[0] || null);

  useEffect(() => {
    return () => {
      if (result?.downloadUrl) URL.revokeObjectURL(result.downloadUrl);
    };
  }, [result]);

  useEffect(() => {
    let cancelled = false;
    let activeUrl = '';

    const updatePreview = async () => {
      if (signMode === 'type') {
        const blob = await renderTypedSignatureToBlob(typedName);
        if (blob && !cancelled) {
          activeUrl = URL.createObjectURL(blob);
          setSigPreviewUrl(activeUrl);
        }
      } else if (signMode === 'upload') {
        if (uploadedSig) {
          activeUrl = URL.createObjectURL(uploadedSig);
          setSigPreviewUrl(activeUrl);
        } else {
          setSigPreviewUrl('');
        }
      } else if (signMode === 'draw') {
        if (hasDrawn && drawCanvasRef.current) {
          setSigPreviewUrl(drawCanvasRef.current.toDataURL('image/png'));
        } else {
          setSigPreviewUrl('');
        }
      }
    };

    updatePreview();

    return () => {
      cancelled = true;
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [signMode, typedName, uploadedSig, hasDrawn]);

  useEffect(() => {
    if (numPages > 0 && pageNumber > numPages) {
      setPageNumber(numPages);
    }
  }, [numPages, pageNumber]);

  useEffect(() => {
    let cancelled = false;
    let renderTask = null;

    if (!pdfDoc || !previewCanvasRef.current) return undefined;

    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;
        const baseViewport = page.getViewport({ scale: 1 });
        const scale = 540 / baseViewport.width;
        const viewport = page.getViewport({ scale });
        const canvas = previewCanvasRef.current;
        if (!canvas || cancelled) return;
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        const ctx = canvas.getContext('2d');
        renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;
      } catch {
        // Ignore cancelled renders
      }
    };

    renderPage();

    return () => {
      cancelled = true;
      if (renderTask) renderTask.cancel();
    };
  }, [pdfDoc, pageNumber]);

  const clearResult = () => {
    if (result?.downloadUrl) URL.revokeObjectURL(result.downloadUrl);
    setResult(null);
    setError(null);
  };

  const getDrawCoords = (e) => {
    const canvas = drawCanvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleDrawStart = (e) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    drawingRef.current = true;
    const ctx = canvas.getContext('2d');
    const { x, y } = getDrawCoords(e);
    ctx.strokeStyle = '#1f2e25';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handleDrawMove = (e) => {
    if (!drawingRef.current || !drawCanvasRef.current) return;
    const ctx = drawCanvasRef.current.getContext('2d');
    const { x, y } = getDrawCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handleDrawEnd = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    setHasDrawn(true);
    if (drawCanvasRef.current) {
      setSigPreviewUrl(drawCanvasRef.current.toDataURL('image/png'));
    }
  };

  const clearDrawPad = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
    setSigPreviewUrl('');
  };

  const startDragOverlay = (e) => {
    e.preventDefault();
    const container = previewContainerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: sigBox.x,
      origY: sigBox.y,
      rectW: rect.width,
      rectH: rect.height,
    };

    const onMove = (moveEvent) => {
      const ds = dragStateRef.current;
      if (!ds) return;
      const dx = (moveEvent.clientX - ds.startX) / ds.rectW;
      const dy = (moveEvent.clientY - ds.startY) / ds.rectH;
      setSigBox((prev) => ({
        ...prev,
        x: Math.max(0, Math.min(1 - prev.w, Number((ds.origX + dx).toFixed(3)))),
        y: Math.max(0, Math.min(1 - prev.h, Number((ds.origY + dy).toFixed(3)))),
      }));
    };

    const onUp = () => {
      dragStateRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const hasSignature =
    (signMode === 'type' && typedName.trim().length > 0) ||
    (signMode === 'draw' && hasDrawn) ||
    (signMode === 'upload' && Boolean(uploadedSig));

  const canSubmit = files.length === 1 && hasSignature && !pdfError;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsProcessing(true);
    clearResult();
    try {
      let sigBlob;
      if (signMode === 'type') {
        sigBlob = await renderTypedSignatureToBlob(typedName);
      } else if (signMode === 'draw') {
        sigBlob = await new Promise((resolve) =>
          drawCanvasRef.current.toBlob((blob) => resolve(blob), 'image/png')
        );
      } else {
        sigBlob = uploadedSig;
      }

      const output = await signPdf(files[0], sigBlob, {
        pageNumber,
        xPct: sigBox.x,
        yPct: sigBox.y,
        widthPct: sigBox.w,
        heightPct: sigBox.h,
      });

      setResult({
        ...output,
        details: `Visible signature placed on page ${pageNumber}.`,
      });
    } catch (err) {
      setError(await parseApiError(err, 'Failed to sign PDF.'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    clearResult();
    setFiles([]);
    setPageNumber(1);
    setSigBox({ x: 0.6, y: 0.78, w: 0.25, h: 0.09 });
    setUploadedSig(null);
    clearDrawPad();
  };

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={(next) => {
        clearResult();
        setFiles(next);
        setPageNumber(1);
      }}
      uploaderTitle="Drop one PDF document to sign"
      uploaderHelper="Supported format: PDF up to 50 MB"
      previewTitle="2. Position Signature on Page"
      previewBadge="Drag to Position"
      actionLabel="Place Signature & Save"
      canSubmit={canSubmit}
      onSubmit={handleSubmit}
      isProcessing={isProcessing}
      error={error}
      result={result}
      onReset={handleReset}
      previewPanel={
        !files[0] ? (
          <div className="rounded-xl bg-cream border border-dashed border-sage/30 p-8 text-center text-xs text-slate-500">
            Upload a PDF document above to preview and position your signature.
          </div>
        ) : pdfLoading ? (
          <div className="rounded-xl bg-cream border border-sage/20 p-10 text-center text-xs text-slate-600">
            Loading PDF page for placement...
          </div>
        ) : pdfError ? (
          <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-xs text-red-700">
            {pdfError}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-cream border border-sage/20 px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-forest font-medium">
                <Move className="w-3.5 h-3.5" />
                Drag the signature box directly onto the page
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={pageNumber <= 1}
                  onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                  className="p-1 rounded hover:bg-pale-sage disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-semibold text-slate-700 px-1">
                  {pageNumber} / {numPages}
                </span>
                <button
                  type="button"
                  disabled={pageNumber >= numPages}
                  onClick={() => setPageNumber((p) => Math.min(numPages, p + 1))}
                  className="p-1 rounded hover:bg-pale-sage disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex justify-center overflow-auto rounded-xl bg-cream border border-sage/20 p-4">
              <div
                ref={previewContainerRef}
                className="relative inline-block shadow-sm border border-sage/30 bg-white select-none"
              >
                <canvas ref={previewCanvasRef} className="block max-w-full h-auto" />
                <div
                  onPointerDown={startDragOverlay}
                  style={{
                    left: `${sigBox.x * 100}%`,
                    top: `${sigBox.y * 100}%`,
                    width: `${sigBox.w * 100}%`,
                    height: `${sigBox.h * 100}%`,
                  }}
                  className="absolute border-2 border-dashed border-forest bg-pale-sage/55 rounded flex items-center justify-center cursor-move touch-none p-1"
                >
                  {sigPreviewUrl ? (
                    <img
                      src={sigPreviewUrl}
                      alt="Signature preview"
                      draggable={false}
                      className="max-w-full max-h-full object-contain pointer-events-none"
                    />
                  ) : (
                    <span className="text-[10px] font-semibold text-forest">Signature</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )
      }
      settingsPanel={
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Signature Method
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'draw', label: 'Draw' },
                { id: 'type', label: 'Type' },
                { id: 'upload', label: 'Upload' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    clearResult();
                    setSignMode(tab.id);
                  }}
                  className={`py-2 rounded-xl text-xs font-semibold border transition-colors ${
                    signMode === tab.id
                      ? 'bg-forest text-white border-forest'
                      : 'bg-white text-slate-700 border-sage/30 hover:bg-pale-sage'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {signMode === 'type' && (
            <div>
              <label htmlFor="sign-typed" className="block text-xs font-semibold text-slate-700 mb-1">
                Typed Signature
              </label>
              <input
                id="sign-typed"
                type="text"
                value={typedName}
                onChange={(e) => setTypedName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-sage/30 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
              />
              <div className="mt-2 rounded-xl bg-cream border border-sage/20 p-3 text-center italic text-lg font-serif text-forest">
                {typedName || 'Signature preview'}
              </div>
            </div>
          )}

          {signMode === 'draw' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">Draw Below</span>
                <button
                  type="button"
                  onClick={clearDrawPad}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-forest hover:underline"
                >
                  <Eraser className="w-3 h-3" />
                  Clear
                </button>
              </div>
              <canvas
                ref={drawCanvasRef}
                width={320}
                height={120}
                onPointerDown={handleDrawStart}
                onPointerMove={handleDrawMove}
                onPointerUp={handleDrawEnd}
                onPointerLeave={handleDrawEnd}
                className="w-full h-28 rounded-xl bg-white border border-sage/35 cursor-crosshair touch-none"
              />
            </div>
          )}

          {signMode === 'upload' && (
            <div>
              <label htmlFor="sign-image" className="block text-xs font-semibold text-slate-700 mb-1">
                Signature Image (PNG/JPG)
              </label>
              <input
                id="sign-image"
                type="file"
                accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                onChange={(e) => setUploadedSig(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-pale-sage file:text-forest file:font-semibold"
              />
            </div>
          )}

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
              <label htmlFor="sig-width">Signature Width</label>
              <span className="text-forest">{Math.round(sigBox.w * 100)}%</span>
            </div>
            <input
              id="sig-width"
              type="range"
              min={12}
              max={60}
              value={Math.round(sigBox.w * 100)}
              onChange={(e) => {
                const nextW = Number(e.target.value) / 100;
                const nextH = Number((nextW * 0.36).toFixed(3));
                setSigBox((prev) => ({
                  ...prev,
                  w: nextW,
                  h: Math.min(0.4, nextH),
                  x: Math.min(prev.x, 1 - nextW),
                  y: Math.min(prev.y, 1 - Math.min(0.4, nextH)),
                }));
              }}
              className="w-full accent-forest"
            />
          </div>

          <p className="text-[11px] text-slate-500">
            Provides visible signature placement on the PDF page, not cryptographic PKI verification.
          </p>
        </div>
      }
    />
  );
}

export default SignPDF;
