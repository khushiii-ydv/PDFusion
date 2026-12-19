import { useCallback, useState } from 'react';
import { validateFiles, verifyFileSignature } from '../utils/fileValidation';

export function useFileUpload({ accept = '.pdf,application/pdf', multiple = false, maxSizeMB = 50 } = {}) {
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState([]);
  const [isValidating, setIsValidating] = useState(false);

  const handleFilesAdded = useCallback(
    async (fileList) => {
      setIsValidating(true);
      const { validFiles, errors: basicErrors } = validateFiles(fileList, {
        accept,
        maxSizeMB,
        multiple,
      });

      const signatureErrors = [];
      const verifiedFiles = [];

      for (const file of validFiles) {
        try {
          const sigResult = await verifyFileSignature(file);
          if (sigResult.valid) {
            verifiedFiles.push(file);
          } else {
            signatureErrors.push(sigResult.reason);
          }
        } catch {
          signatureErrors.push(`Could not read "${file.name}".`);
        }
      }

      setErrors([...basicErrors, ...signatureErrors]);

      if (verifiedFiles.length > 0) {
        setFiles((prev) => {
          if (!multiple) {
            return [verifiedFiles[0]];
          }
          const existingKeys = new Set(prev.map((f) => `${f.name}-${f.size}-${f.lastModified}`));
          const uniqueNew = verifiedFiles.filter(
            (f) => !existingKeys.has(`${f.name}-${f.size}-${f.lastModified}`)
          );
          return [...prev, ...uniqueNew];
        });
      }

      setIsValidating(false);
    },
    [accept, maxSizeMB, multiple]
  );

  const removeFile = useCallback((indexToRemove) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  }, []);

  const clearFiles = useCallback(() => {
    setFiles([]);
    setErrors([]);
  }, []);

  return {
    files,
    setFiles,
    errors,
    setErrors,
    isValidating,
    handleFilesAdded,
    removeFile,
    clearFiles,
  };
}

export default useFileUpload;
