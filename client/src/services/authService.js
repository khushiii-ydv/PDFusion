import api from './api';

export async function registerUser({ name, email, password }) {
  const response = await api.post('/auth/register', { name, email, password });
  return response.data;
}

export async function loginUser({ email, password }) {
  const response = await api.post('/auth/login', { email, password });
  return response.data;
}

export async function fetchCurrentUser() {
  const response = await api.get('/auth/me');
  return response.data;
}

export async function fetchJobs() {
  const response = await api.get('/jobs');
  return response.data;
}

export async function fetchJobById(jobId) {
  const response = await api.get(`/jobs/${jobId}`);
  return response.data;
}

export async function downloadJobFile(jobId, fallbackName = 'PDFusion_output.pdf') {
  const response = await api.get(`/jobs/${jobId}/download`, {
    responseType: 'blob',
    timeout: 60000,
  });
  const blob = response.data;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fallbackName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function deleteJobById(jobId) {
  await api.delete(`/jobs/${jobId}`);
}
