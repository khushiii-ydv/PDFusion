const DEFAULT_MAX_SIZE_MB = 50;

export function validateFiles(
  fileList,
  { accept = '.pdf', maxSizeMB = DEFAULT_MAX_SIZE_MB, multiple = false } = {}
) {
  const files = Array.from(fileList || []);
  const validFiles = [];
  const errors = [];

  if (files.length === 0) {
    return { validFiles, errors };
  }

  const allowedTokens = accept
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  const filesToCheck = multiple ? files : [files[0]];
  if (!multiple && files.length > 1) {
    errors.push('Only one file can be uploaded for this tool. Using the first selected file.');
  }

  const maxBytes = maxSizeMB * 1024 * 1024;

  for (const file of filesToCheck) {
    const fileName = file.name.toLowerCase();
    const fileType = (file.type || '').toLowerCase();

    const matchesType =
      allowedTokens.length === 0 ||
      allowedTokens.some((token) => {
        if (token.startsWith('.')) {
          return fileName.endsWith(token);
        }
        return fileType === token;
      });

    if (!matchesType) {
      errors.push(`"${file.name}" is not a supported file format (${accept}).`);
      continue;
    }

    if (file.size === 0) {
      errors.push(`"${file.name}" is empty (0 bytes).`);
      continue;
    }

    if (file.size > maxBytes) {
      errors.push(`"${file.name}" exceeds the ${maxSizeMB} MB file size limit.`);
      continue;
    }

    validFiles.push(file);
  }

  return { validFiles, errors };
}

/**
 * Inspect the leading bytes of an uploaded file so spoofed extensions are caught client-side.
 */
export async function verifyFileSignature(file) {
  const name = file.name.toLowerCase();
  const headerSlice = await file.slice(0, 8).arrayBuffer();
  const bytes = new Uint8Array(headerSlice);

  if (name.endsWith('.pdf')) {
    const header = String.fromCharCode(...bytes.slice(0, 5));
    if (header !== '%PDF-') {
      return { valid: false, reason: `"${file.name}" does not have a valid PDF file header.` };
    }
    return { valid: true };
  }

  if (name.endsWith('.png')) {
    const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    const matches = pngSig.every((b, idx) => bytes[idx] === b);
    if (!matches) {
      return { valid: false, reason: `"${file.name}" is not a valid PNG image.` };
    }
    return { valid: true };
  }

  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) {
    const matches = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (!matches) {
      return { valid: false, reason: `"${file.name}" is not a valid JPEG image.` };
    }
    return { valid: true };
  }

  if (name.endsWith('.docx')) {
    const matches = bytes[0] === 0x50 && bytes[1] === 0x4b;
    if (!matches) {
      return { valid: false, reason: `"${file.name}" is not a valid DOCX archive.` };
    }
    return { valid: true };
  }

  return { valid: true };
}
