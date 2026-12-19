import { useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import { getToolById } from '../utils/toolsConfig';

function HTMLToPDF() {
  const tool = getToolById('html-to-pdf');
  const [mode, setMode] = useState('markdown');
  const [content, setContent] = useState('# PDFusion Document\n\nWrite or paste Markdown or HTML content here.');
  const [pageSize, setPageSize] = useState('A4');
  const [orientation, setOrientation] = useState('portrait');

  return (
    <ToolPageLayout
      tool={tool}
      showUploader={false}
      actionLabel="Generate PDF"
      canSubmit={content.trim().length > 0}
      onReset={() => {
        setMode('markdown');
        setContent('# PDFusion Document\n\nWrite or paste Markdown or HTML content here.');
        setPageSize('A4');
        setOrientation('portrait');
      }}
      previewPanel={
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            {['markdown', 'html'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setMode(tab)}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold uppercase transition-colors ${
                  mode === tab
                    ? 'bg-forest text-white'
                    : 'bg-pale-sage text-forest hover:bg-sage/25'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <textarea
            rows={12}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              mode === 'markdown' ? 'Enter Markdown content...' : 'Enter HTML content...'
            }
            className="w-full rounded-xl border border-sage/30 bg-cream/60 p-4 font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
          />
        </div>
      }
      settingsPanel={
        <div className="space-y-4">
          <div>
            <label htmlFor="html-page-size" className="block text-xs font-semibold text-slate-700 mb-1">
              Page Size
            </label>
            <select
              id="html-page-size"
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-sage/30 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
            >
              <option value="A4">A4</option>
              <option value="Letter">Letter</option>
              <option value="Legal">Legal</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Orientation</label>
            <div className="grid grid-cols-2 gap-2">
              {['portrait', 'landscape'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setOrientation(opt)}
                  className={`py-2 rounded-xl text-xs font-semibold border capitalize transition-colors ${
                    orientation === opt
                      ? 'bg-forest text-white border-forest'
                      : 'bg-white text-slate-700 border-sage/30 hover:bg-pale-sage'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            HTML input is sanitized server-side and external resource loading is restricted before
            generating the PDF.
          </p>
        </div>
      }
    />
  );
}

export default HTMLToPDF;
