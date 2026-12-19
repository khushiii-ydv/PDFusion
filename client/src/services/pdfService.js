import api from './api';

function extractFilenameFromHeader(headerValue, fallbackName) {
  if (!headerValue) return fallbackName;
  const utf8Match = headerValue.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      return fallbackName;
    }
  }
  const plainMatch = headerValue.match(/filename="?([^";]+)"?/i);
  return plainMatch?.[1] || fallbackName;
}

export async function parseApiError(error, fallback = 'An error occurred while processing the file.') {
  const data = error?.response?.data;
  if (data instanceof Blob) {
    try {
      const text = await data.text();
      const parsed = JSON.parse(text);
      if (parsed?.detail) {
        return typeof parsed.detail === 'string' ? parsed.detail : JSON.stringify(parsed.detail);
      }
    } catch {
      // Fall through to default error message
    }
  } else if (data?.detail) {
    return typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail);
  }
  return error?.message || fallback;
}

async function postForFile(endpoint, formData, fallbackFilename) {
  const response = await api.post(endpoint, formData, {
    responseType: 'blob',
    timeout: 120000,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  const blob = response.data;
  const contentDisposition = response.headers?.['content-disposition'];
  const filename = extractFilenameFromHeader(contentDisposition, fallbackFilename);
  const downloadUrl = URL.createObjectURL(blob);

  return {
    blob,
    filename,
    fileSize: blob.size,
    downloadUrl,
    headers: response.headers || {},
  };
}

export async function mergePdfs(files) {
  const formData = new FormData();
  for (const file of files) {
    formData.append('files', file);
  }
  return postForFile('/pdf/merge', formData, 'PDFusion_merged.pdf');
}

export async function splitPdf(file, { mode = 'ranges', ranges = '' }) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('mode', mode);
  formData.append('ranges', ranges);
  return postForFile('/pdf/split', formData, 'PDFusion_split.zip');
}

export async function removePages(file, pages) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('pages', Array.isArray(pages) ? pages.join(', ') : pages);
  return postForFile('/pdf/remove-pages', formData, 'PDFusion_pages_removed.pdf');
}

export async function rotatePdf(file, { rotations, angle = 90, scope = 'all', pages = '' }) {
  const formData = new FormData();
  formData.append('file', file);
  if (rotations && Object.keys(rotations).length > 0) {
    formData.append('rotations', JSON.stringify(rotations));
  }
  formData.append('angle', String(angle));
  formData.append('scope', scope);
  formData.append('pages', Array.isArray(pages) ? pages.join(', ') : pages);
  return postForFile('/pdf/rotate', formData, 'PDFusion_rotated.pdf');
}

export async function addPageNumbers(
  file,
  { startPage = 1, startNumber = 1, position = 'bottom-center', fontSize = 11, numberFormat = 'number' }
) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('start_page', String(startPage));
  formData.append('start_number', String(startNumber));
  formData.append('position', position);
  formData.append('font_size', String(fontSize));
  formData.append('number_format', numberFormat);
  return postForFile('/pdf/page-numbers', formData, 'PDFusion_numbered.pdf');
}

export async function applyWatermark(
  file,
  {
    watermarkType = 'text',
    text = '',
    image = null,
    opacity = 30,
    position = 'center',
    rotation = 45,
    pageScope = 'all',
    pages = '',
  }
) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('watermark_type', watermarkType);
  formData.append('text', text);
  formData.append('opacity', String(opacity));
  formData.append('position', position);
  formData.append('rotation', String(rotation));
  formData.append('page_scope', pageScope);
  formData.append('pages', pages);
  if (watermarkType === 'image' && image) {
    formData.append('image', image);
  }
  return postForFile('/pdf/watermark', formData, 'PDFusion_watermarked.pdf');
}

export async function imagesToPdf(files, { orientation = 'portrait', margin = 'small', pageSize = 'A4' }) {
  const formData = new FormData();
  for (const file of files) {
    formData.append('files', file);
  }
  formData.append('orientation', orientation);
  formData.append('margin', margin);
  formData.append('page_size', pageSize);
  return postForFile('/convert/images-to-pdf', formData, 'PDFusion_images.pdf');
}

export async function htmlToPdf({ content, mode = 'markdown', pageSize = 'A4', orientation = 'portrait' }) {
  const formData = new FormData();
  formData.append('content', content);
  formData.append('mode', mode);
  formData.append('page_size', pageSize);
  formData.append('orientation', orientation);
  return postForFile('/convert/html-to-pdf', formData, `PDFusion_${mode}.pdf`);
}

export async function documentToPdf(file) {
  const formData = new FormData();
  formData.append('file', file);
  return postForFile('/convert/document-to-pdf', formData, 'PDFusion_document.pdf');
}

export async function pdfToImages(file, { format = 'png', dpi = 200 }) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('format', format);
  formData.append('dpi', String(dpi));
  return postForFile('/convert/pdf-to-images', formData, 'PDFusion_images.zip');
}

export async function extractText(file) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post('/pdf/extract-text', formData, {
    timeout: 120000,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
}

export async function compressPdf(file, level = 'medium') {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('level', level);
  return postForFile('/pdf/compress', formData, 'PDFusion_compressed.pdf');
}

export async function protectPdf(
  file,
  { password, confirmPassword, allowPrint = true, allowCopy = false, allowModify = false }
) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('password', password);
  formData.append('confirm_password', confirmPassword);
  formData.append('allow_print', String(allowPrint));
  formData.append('allow_copy', String(allowCopy));
  formData.append('allow_modify', String(allowModify));
  return postForFile('/pdf/protect', formData, 'PDFusion_protected.pdf');
}

export async function unlockPdf(file, password) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('password', password);
  return postForFile('/pdf/unlock', formData, 'PDFusion_unlocked.pdf');
}

export async function signPdf(
  file,
  signatureBlobOrFile,
  { pageNumber = 1, xPct = 0.6, yPct = 0.78, widthPct = 0.25, heightPct = 0.08 }
) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append(
    'signature',
    signatureBlobOrFile,
    signatureBlobOrFile.name || 'signature.png'
  );
  formData.append('page_number', String(pageNumber));
  formData.append('x_pct', String(xPct));
  formData.append('y_pct', String(yPct));
  formData.append('width_pct', String(widthPct));
  formData.append('height_pct', String(heightPct));
  return postForFile('/pdf/sign', formData, 'PDFusion_signed.pdf');
}

export async function uploadPdfForMetadata(file) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post('/pdf/metadata/upload', formData, {
    timeout: 60000,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
}

export async function getPdfMetadata(docId) {
  const response = await api.get(`/pdf/metadata/${docId}`);
  return response.data;
}

export async function updatePdfMetadata(docId, { title = '', author = '', subject = '', keywords = '' }) {
  const response = await api.put(
    `/pdf/metadata/${docId}`,
    { title, author, subject, keywords },
    { responseType: 'blob', timeout: 60000 }
  );

  const blob = response.data;
  const contentDisposition = response.headers?.['content-disposition'];
  const filename = extractFilenameFromHeader(contentDisposition, 'PDFusion_metadata.pdf');
  const downloadUrl = URL.createObjectURL(blob);

  return {
    blob,
    filename,
    fileSize: blob.size,
    downloadUrl,
  };
}
