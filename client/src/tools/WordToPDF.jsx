import { useEffect, useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import { documentToPdf, parseApiError } from '../services/pdfService';
import { getToolById } from '../utils/toolsConfig';

function WordToPDF() {
  const tool = getToolById('word-to-pdf');
  const [files, setFiles] = useState([]);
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

  const canSubmit = files.length === 1;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsProcessing(true);
    clearResult();
    try {
      const output = await documentToPdf(files[0]);
      const engine = output.headers?.['x-pdfusion-engine'];
      setResult({
        ...output,
        details:
          engine === 'libreoffice'
            ? 'Converted with LibreOffice preserving document layout.'
            : engine === 'python-docx'
              ? 'Converted Word document (headings, lists, formatting, and tables) via python-docx + ReportLab.'
              : 'Formatted plain text document into a clean PDF.',
      });
    } catch (err) {
      setError(await parseApiError(err, 'Failed to convert document to PDF.'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    clearResult();
    setFiles([]);
  };

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={(next) => {
        clearResult();
        setFiles(next);
      }}
      uploaderTitle="Drop a .docx or .txt file here or click to browse"
      uploaderHelper="Supported formats: DOCX, TXT up to 50 MB"
      actionLabel="Convert to PDF"
      canSubmit={canSubmit}
      onSubmit={handleSubmit}
      isProcessing={isProcessing}
      error={error}
      result={result}
      onReset={handleReset}
      settingsPanel={
        <p className="text-xs text-slate-600 leading-relaxed">
          Word documents (<code className="text-forest">.docx</code>) use LibreOffice when
          installed locally, or fall back automatically to <code className="text-forest">python-docx</code>{' '}
          + ReportLab preserving headings, emphasis, lists, and tables. Plain text (
          <code className="text-forest">.txt</code>) files are formatted cleanly onto A4 PDF pages.
        </p>
      }
    />
  );
}

export default WordToPDF;
