import { useEffect, useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import {
  parseApiError,
  updatePdfMetadata,
  uploadPdfForMetadata,
} from '../services/pdfService';
import { getToolById } from '../utils/toolsConfig';

function MetadataPDF() {
  const tool = getToolById('metadata');
  const [files, setFiles] = useState([]);
  const [docId, setDocId] = useState(null);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [subject, setSubject] = useState('');
  const [keywords, setKeywords] = useState('');
  const [isLoadingMeta, setIsLoadingMeta] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    return () => {
      if (result?.downloadUrl) URL.revokeObjectURL(result.downloadUrl);
    };
  }, [result]);

  const clearResult = () => {
    if (result?.downloadUrl) URL.revokeObjectURL(result.downloadUrl);
    setResult(null);
    setError(null);
  };

  const handleFilesChange = async (nextFiles) => {
    clearResult();
    setFiles(nextFiles);
    setDocId(null);

    if (nextFiles.length === 0) {
      setTitle('');
      setAuthor('');
      setSubject('');
      setKeywords('');
      return;
    }

    setIsLoadingMeta(true);
    try {
      const data = await uploadPdfForMetadata(nextFiles[0]);
      setDocId(data.id);
      setTitle(data.metadata?.title || '');
      setAuthor(data.metadata?.author || '');
      setSubject(data.metadata?.subject || '');
      setKeywords(data.metadata?.keywords || '');
    } catch (err) {
      setError(await parseApiError(err, 'Failed to read PDF metadata.'));
    } finally {
      setIsLoadingMeta(false);
    }
  };

  const canSubmit = Boolean(docId) && !isLoadingMeta;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsProcessing(true);
    clearResult();
    try {
      const output = await updatePdfMetadata(docId, {
        title,
        author,
        subject,
        keywords,
      });
      setResult({
        ...output,
        details: 'Metadata fields updated and embedded into the downloadable PDF.',
      });
    } catch (err) {
      setError(await parseApiError(err, 'Failed to update PDF metadata.'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    clearResult();
    setFiles([]);
    setDocId(null);
    setTitle('');
    setAuthor('');
    setSubject('');
    setKeywords('');
  };

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={handleFilesChange}
      uploaderTitle="Drop one PDF document to inspect or edit metadata"
      uploaderHelper="Supported format: PDF up to 50 MB"
      actionLabel="Save Metadata"
      canSubmit={canSubmit}
      onSubmit={handleSubmit}
      isProcessing={isProcessing || isLoadingMeta}
      error={error}
      result={result}
      onReset={handleReset}
      settingsPanel={
        <div className="space-y-3">
          {isLoadingMeta && (
            <p className="text-[11px] font-medium text-forest bg-pale-sage border border-sage/25 rounded-lg px-3 py-2">
              Reading existing metadata from PDF...
            </p>
          )}
          {docId && !isLoadingMeta && (
            <p className="text-[11px] font-medium text-forest bg-pale-sage border border-sage/25 rounded-lg px-3 py-2">
              Metadata loaded from server. Edit fields below and click Save Metadata.
            </p>
          )}
          <div>
            <label htmlFor="meta-title" className="block text-xs font-semibold text-slate-700 mb-1">
              Title
            </label>
            <input
              id="meta-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Document title"
              className="w-full px-3 py-2 rounded-xl border border-sage/30 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
            />
          </div>
          <div>
            <label htmlFor="meta-author" className="block text-xs font-semibold text-slate-700 mb-1">
              Author
            </label>
            <input
              id="meta-author"
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Author name"
              className="w-full px-3 py-2 rounded-xl border border-sage/30 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
            />
          </div>
          <div>
            <label htmlFor="meta-subject" className="block text-xs font-semibold text-slate-700 mb-1">
              Subject
            </label>
            <input
              id="meta-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Document subject"
              className="w-full px-3 py-2 rounded-xl border border-sage/30 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
            />
          </div>
          <div>
            <label htmlFor="meta-keywords" className="block text-xs font-semibold text-slate-700 mb-1">
              Keywords
            </label>
            <input
              id="meta-keywords"
              type="text"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="comma, separated, keywords"
              className="w-full px-3 py-2 rounded-xl border border-sage/30 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
            />
          </div>
        </div>
      }
    />
  );
}

export default MetadataPDF;
