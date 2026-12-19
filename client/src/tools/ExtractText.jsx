import { useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import { getToolById } from '../utils/toolsConfig';

function ExtractText() {
  const tool = getToolById('extract-text');
  const [files, setFiles] = useState([]);

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={setFiles}
      uploaderTitle="Drop one PDF document to extract text"
      uploaderHelper="Supported format: PDF up to 50 MB"
      actionLabel="Extract Text"
      canSubmit={files.length === 1}
      onReset={() => setFiles([])}
      previewPanel={
        <div className="space-y-3">
          <textarea
            readOnly
            rows={8}
            value=""
            placeholder="Extracted text will appear here once processed in Phase 5, with copy-to-clipboard and .txt download options."
            className="w-full rounded-xl border border-sage/30 bg-cream/60 p-4 text-xs text-slate-700 focus:outline-none"
          />
          <p className="text-[11px] text-slate-500">
            Note: Scanned image-only PDFs without embedded text will display an informative notice.
          </p>
        </div>
      }
      settingsPanel={
        <p className="text-xs text-slate-600 leading-relaxed">
          Extracts readable text layer page by page using PyMuPDF so you can copy it or save it as
          a <code className="text-forest">.txt</code> file.
        </p>
      }
    />
  );
}

export default ExtractText;
