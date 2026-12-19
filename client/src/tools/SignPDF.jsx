import { useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import { getToolById } from '../utils/toolsConfig';

function SignPDF() {
  const tool = getToolById('sign');
  const [files, setFiles] = useState([]);
  const [signMode, setSignMode] = useState('type');
  const [typedName, setTypedName] = useState('Alex Morgan');
  const [pageNumber, setPageNumber] = useState(1);

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={setFiles}
      uploaderTitle="Drop one PDF document to sign"
      uploaderHelper="Supported format: PDF up to 50 MB"
      actionLabel="Place Signature & Save"
      canSubmit={files.length === 1}
      onReset={() => {
        setFiles([]);
        setSignMode('type');
        setTypedName('Alex Morgan');
        setPageNumber(1);
      }}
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
                  onClick={() => setSignMode(tab.id)}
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
            <div className="rounded-xl bg-cream border border-dashed border-sage/40 p-4 text-center text-xs text-slate-500">
              Interactive signature drawing pad connects in Phase 6.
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
                accept=".png,.jpg,.jpeg"
                className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-pale-sage file:text-forest file:font-semibold"
              />
            </div>
          )}

          <div>
            <label htmlFor="sign-page" className="block text-xs font-semibold text-slate-700 mb-1">
              Target Page Number
            </label>
            <input
              id="sign-page"
              type="number"
              min={1}
              value={pageNumber}
              onChange={(e) => setPageNumber(Number(e.target.value) || 1)}
              className="w-full px-3.5 py-2 rounded-xl border border-sage/30 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
            />
          </div>

          <p className="text-[11px] text-slate-500">
            Provides visible signature placement on the PDF page, not cryptographic PKI signing.
          </p>
        </div>
      }
    />
  );
}

export default SignPDF;
