import axios from 'axios';

// Use Vite proxy in dev if VITE_API_URL is empty
const baseURL = import.meta.env.VITE_API_URL || '';

const api = axios.create({
  baseURL,
  timeout: 60000,
});

// Upload files (field name must be "files")
export async function uploadFiles(files) {
  const form = new FormData();
  for (const file of files) {
    form.append('files', file);
  }
  const { data } = await api.post('/api/upload', form);
  return data;
}

// Get all files (optional search)
export async function listFiles(search = '') {
  const { data } = await api.get('/api/files', {
    params: search ? { search } : {},
  });
  return data;
}

// Delete file by id (stored filename)
export async function deleteFile(id) {
  const { data } = await api.delete(`/api/files/${encodeURIComponent(id)}`);
  return data;
}

export function downloadUrl(id) {
  return `${baseURL}/api/files/${encodeURIComponent(id)}/download`;
}

export function previewUrl(id) {
  return `${baseURL}/api/files/${encodeURIComponent(id)}/preview`;
}

export default api;
