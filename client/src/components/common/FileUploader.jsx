import { useRef, useState } from 'react';
import { UploadCloud, FileText, X, AlertCircle, Loader2 } from 'lucide-react';
import { formatFileSize } from '../../utils/formatFileSize';
import { validateFiles, verifyFileSignature } from '../../utils/fileValidation';

function FileUploader({
  files = [],
  onFilesChange,
  accept = '.pdf,application/pdf',
  multiple = false,
  maxSizeMB = 50,
  showFileList = true,
  title = 'Drop your file here or click to browse',
  helperText = 'Supported format: PDF up to 50 MB',
}) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [validationErrors, setValidationErrors] = useState([]);

  const handleSelected = async (fileList) => {
    setIsValidating(true);
    const { validFiles, errors } = validateFiles(fileList, { accept, maxSizeMB, multiple });

    const signatureErrors = [];
    const verifiedFiles = [];

    for (const file of validFiles) {
      try {
        const result = await verifyFileSignature(file);
        if (result.valid) {
          verifiedFiles.push(file);
        } else {
          signatureErrors.push(result.reason);
        }
      } catch {
        signatureErrors.push(`Could not read "${file.name}".`);
      }
    }

    setValidationErrors([...errors, ...signatureErrors]);
    setIsValidating(false);

    if (verifiedFiles.length === 0) return;

    if (multiple) {
      const existingKeys = new Set(files.map((f) => `${f.name}-${f.size}-${f.lastModified}`));
      const uniqueNew = verifiedFiles.filter(
        (f) => !existingKeys.has(`${f.name}-${f.size}-${f.lastModified}`)
      );
      onFilesChange([...files, ...uniqueNew]);
    } else {
      onFilesChange([verifiedFiles[0]]);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    handleSelected(event.dataTransfer.files);
  };

  const handleRemove = (indexToRemove) => {
    onFilesChange(files.filter((_, idx) => idx !== indexToRemove));
  };

  return (
    <div className="space-y-4">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-colors ${
          isDragging
            ? 'border-forest bg-pale-sage'
            : 'border-sage/40 bg-white hover:border-forest hover:bg-pale-sage/50'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={(e) => {
            handleSelected(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />

        <div className="mx-auto w-12 h-12 rounded-xl bg-pale-sage text-forest flex items-center justify-center mb-3">
          {isValidating ? (
            <Loader2 className="w-6 h-6 animate-spin" />
          ) : (
            <UploadCloud className="w-6 h-6" />
          )}
        </div>
        <p className="text-sm font-semibold text-slate-900">
          {isValidating ? 'Validating file content...' : title}
        </p>
        <p className="text-xs text-slate-500 mt-1">{helperText}</p>
        <span className="inline-block mt-4 px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest/90 transition-colors">
          Select {multiple ? 'Files' : 'File'}
        </span>
      </div>

      {validationErrors.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 space-y-1">
          {validationErrors.map((err, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{err}</span>
            </div>
          ))}
        </div>
      )}

      {showFileList && files.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>
              Selected {files.length} {files.length === 1 ? 'file' : 'files'}
            </span>
            {files.length > 1 && (
              <button
                type="button"
                onClick={() => onFilesChange([])}
                className="text-forest hover:underline"
              >
                Clear all
              </button>
            )}
          </div>
          <ul className="space-y-2">
            {files.map((file, idx) => (
              <li
                key={`${file.name}-${file.size}-${idx}`}
                className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-cream border border-sage/25"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-pale-sage text-forest flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{file.name}</p>
                    <p className="text-xs text-slate-500">{formatFileSize(file.size)}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  aria-label={`Remove ${file.name}`}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-white hover:text-red-600 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default FileUploader;
