import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Info, Eye, Download, RotateCcw, AlertCircle, Loader2 } from 'lucide-react';
import Navbar from '../common/Navbar';
import Sidebar from '../common/Sidebar';
import FileUploader from '../common/FileUploader';
import PDFViewer from '../pdf/PDFViewer';
import DownloadResult from '../pdf/DownloadResult';
import { getCategoryById } from '../../utils/toolsConfig';

function ToolPageLayout({
  tool,
  files = [],
  onFilesChange,
  showUploader = true,
  showFileList = true,
  uploaderTitle,
  uploaderHelper,
  settingsPanel,
  previewPanel,
  previewTitle,
  previewBadge,
  actionLabel,
  canSubmit = false,
  onSubmit,
  isProcessing = false,
  error = null,
  result = null,
  onReset,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const category = getCategoryById(tool.category);
  const Icon = tool.icon;
  const isPdfTool = tool.accept.includes('.pdf');
  const isConnected = typeof onSubmit === 'function';

  const renderDefaultPreview = () => {
    if (isPdfTool && !tool.multiple) {
      return <PDFViewer file={files[0] || null} />;
    }

    return (
      <div className="rounded-xl bg-cream border border-dashed border-sage/30 p-8 text-center">
        {files.length > 0 ? (
          <div className="space-y-1">
            <p className="text-sm font-semibold text-forest">
              {files.length} {files.length === 1 ? 'file' : 'files'} ready for processing
            </p>
            <p className="text-xs text-slate-500">
              Review your settings on the right before running {tool.name}.
            </p>
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            Upload a document above to preview and configure options.
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      <Navbar showSidebarToggle onToggleSidebar={() => setSidebarOpen(true)} />

      <div className="flex-1 flex">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-8">
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:underline"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Dashboard
              </Link>
              {category && (
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-pale-sage text-forest border border-sage/20">
                  {category.title}
                </span>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-sage/20 shadow-sm p-6 sm:p-8">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-forest text-white flex items-center justify-center shrink-0">
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-slate-900">{tool.name}</h1>
                  <p className="text-sm text-slate-600 mt-1">{tool.description}</p>
                </div>
              </div>
            </div>

            {result && (
              <DownloadResult
                title={`${tool.name} Complete`}
                filename={result.filename}
                fileSize={result.fileSize}
                downloadUrl={result.downloadUrl}
                details={result.details}
                onReset={onReset}
              />
            )}

            {error && (
              <div className="rounded-2xl bg-red-50 border border-red-200 px-5 py-4 flex items-start gap-3 text-sm text-red-700">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Processing failed</p>
                  <p className="text-xs mt-0.5">{error}</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                {showUploader && (
                  <div className="bg-white rounded-2xl border border-sage/20 shadow-sm p-6">
                    <h2 className="text-sm font-semibold text-slate-900 mb-4">1. Upload Document</h2>
                    <FileUploader
                      files={files}
                      onFilesChange={onFilesChange}
                      accept={tool.accept}
                      multiple={tool.multiple}
                      showFileList={showFileList}
                      title={uploaderTitle}
                      helperText={uploaderHelper}
                    />
                  </div>
                )}

                <div className="bg-white rounded-2xl border border-sage/20 shadow-sm p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Eye className="w-4 h-4 text-forest" />
                      <h2 className="text-sm font-semibold text-slate-900">
                        {previewTitle || (showUploader ? '2. Document Preview' : 'Document Preview')}
                      </h2>
                    </div>
                    {previewBadge && (
                      <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-pale-sage text-forest border border-sage/20">
                        {previewBadge}
                      </span>
                    )}
                  </div>

                  {previewPanel || renderDefaultPreview()}
                </div>
              </div>

              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-sage/20 shadow-sm p-6 space-y-5">
                  <h2 className="text-sm font-semibold text-slate-900">Tool Settings</h2>

                  {settingsPanel ? (
                    <div className="space-y-4">{settingsPanel}</div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      No additional configuration required before processing.
                    </p>
                  )}

                  <div className="pt-2 border-t border-sage/15 space-y-3">
                    <button
                      type="button"
                      onClick={isConnected ? onSubmit : undefined}
                      disabled={!isConnected || !canSubmit || isProcessing}
                      title={isConnected ? undefined : `Connected to backend in ${tool.phase}`}
                      className="w-full py-2.5 px-4 rounded-xl bg-forest text-white text-sm font-semibold hover:bg-forest/90 disabled:opacity-55 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors shadow-sm"
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <Download className="w-4 h-4" />
                          {actionLabel || `Run ${tool.name}`}
                        </>
                      )}
                    </button>

                    {onReset && (
                      <button
                        type="button"
                        onClick={onReset}
                        disabled={isProcessing || (!canSubmit && files.length === 0 && !result && !error)}
                        className="w-full py-2 px-4 rounded-xl border border-sage/30 text-xs font-medium text-slate-700 hover:bg-pale-sage disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset workspace
                      </button>
                    )}
                  </div>
                </div>

                {!isConnected && (
                  <div className="rounded-2xl bg-pale-sage/80 border border-sage/25 p-4 flex items-start gap-3">
                    <Info className="w-4 h-4 text-forest shrink-0 mt-0.5" />
                    <div className="text-xs text-slate-700 leading-relaxed">
                      <p className="font-semibold text-forest mb-0.5">
                        Preview Ready · Backend in {tool.phase}
                      </p>
                      <p>
                        Processing and file download for {tool.name} will be connected to the FastAPI
                        service in {tool.phase}.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default ToolPageLayout;
