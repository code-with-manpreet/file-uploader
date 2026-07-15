import { useCallback, useEffect, useState } from 'react';
import { deleteFile, downloadUrl, listFiles, previewUrl, uploadFiles } from './services/api';
import { formatBytes, formatDate } from './utils/format';

export default function App() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState([]); // File objects from input
  const [preview, setPreview] = useState(null); // file object for modal

  // Load file list from API
  const loadFiles = useCallback(async (q = search) => {
    setLoading(true);
    setError('');
    try {
      const res = await listFiles(q);
      setFiles(res.data || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load files');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadFiles('');
  }, []); // load once on mount

  // When user picks files
  const onFileChange = (e) => {
    const list = Array.from(e.target.files || []);
    setSelected(list);
    setMessage('');
  };

  // Upload selected files
  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selected.length) {
      setError('Please choose at least one file');
      return;
    }

    setUploading(true);
    setError('');
    setMessage('');

    try {
      const res = await uploadFiles(selected);
      setMessage(res.message || 'Upload done');
      setSelected([]);
      // reset file input
      e.target.reset?.();
      await loadFiles(search);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  // Delete file
  const handleDelete = async (file) => {
    const ok = window.confirm(`Delete "${file.originalName}"?`);
    if (!ok) return;

    try {
      await deleteFile(file.id);
      setMessage('File deleted');
      if (preview?.id === file.id) setPreview(null);
      await loadFiles(search);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Delete failed');
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    loadFiles(search);
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-4xl px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-indigo-700">File Uploader</h1>
            <p className="text-xs text-slate-500">Simple project · Express + Multer + React</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 space-y-6">
        {/* Alerts */}
        {error && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 text-sm">
            {error}
          </div>
        )}
        {message && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 text-sm">
            {message}
          </div>
        )}

        {/* Upload card */}
        <section className="card p-5">
          <h2 className="font-semibold text-lg mb-1">Upload files</h2>
          <p className="text-sm text-slate-500 mb-4">Max 25MB per file · Multiple files allowed</p>

          <form onSubmit={handleUpload} className="space-y-4">
            <input
              type="file"
              multiple
              onChange={onFileChange}
              className="block w-full text-sm text-slate-600
                file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0
                file:text-sm file:font-medium file:bg-indigo-50 file:text-indigo-700
                hover:file:bg-indigo-100"
            />

            {selected.length > 0 && (
              <ul className="text-sm text-slate-600 space-y-1 bg-slate-50 rounded-lg p-3">
                {selected.map((f) => (
                  <li key={`${f.name}-${f.size}`}>
                    {f.name} <span className="text-slate-400">({formatBytes(f.size)})</span>
                  </li>
                ))}
              </ul>
            )}

            <button type="submit" className="btn-primary" disabled={uploading || !selected.length}>
              {uploading ? 'Uploading…' : 'Upload'}
            </button>
          </form>
        </section>

        {/* File list card */}
        <section className="card overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-lg">Your files</h2>
              <p className="text-xs text-slate-500">
                {loading ? 'Loading…' : `${files.length} file(s)`}
              </p>
            </div>

            <form onSubmit={handleSearch} className="flex gap-2 w-full sm:w-auto">
              <input
                className="input sm:w-56"
                placeholder="Search by name…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button type="submit" className="btn-secondary">
                Search
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setSearch('');
                  loadFiles('');
                }}
              >
                Reset
              </button>
            </form>
          </div>

          {loading && (
            <p className="p-8 text-center text-slate-500 text-sm">Loading files…</p>
          )}

          {!loading && files.length === 0 && (
            <p className="p-8 text-center text-slate-500 text-sm">
              No files yet. Upload something above!
            </p>
          )}

          {!loading && files.length > 0 && (
            <ul className="divide-y divide-slate-100">
              {files.map((file) => (
                <li
                  key={file.id}
                  className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-3 hover:bg-slate-50"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {file.isImage ? (
                      <img
                        src={previewUrl(file.id)}
                        alt=""
                        className="h-10 w-10 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs font-bold shrink-0">
                        FILE
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">{file.originalName}</p>
                      <p className="text-xs text-slate-500">
                        {formatBytes(file.size)} · {formatDate(file.uploadDate)}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      className="btn-secondary !py-1.5 !px-3 !text-xs"
                      onClick={() => setPreview(file)}
                    >
                      Preview
                    </button>
                    <a
                      href={downloadUrl(file.id)}
                      className="btn-secondary !py-1.5 !px-3 !text-xs"
                    >
                      Download
                    </a>
                    <button
                      type="button"
                      className="btn-danger !py-1.5 !px-3 !text-xs"
                      onClick={() => handleDelete(file)}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      {/* Simple preview modal */}
      {preview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setPreview(null)}
        >
          <div
            className="card max-w-2xl w-full max-h-[90vh] overflow-auto p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <h3 className="font-semibold truncate">{preview.originalName}</h3>
                <p className="text-xs text-slate-500">
                  {formatBytes(preview.size)} · {formatDate(preview.uploadDate)}
                </p>
              </div>
              <button type="button" className="btn-secondary !py-1 !px-2" onClick={() => setPreview(null)}>
                Close
              </button>
            </div>

            {preview.isImage ? (
              <img
                src={previewUrl(preview.id)}
                alt={preview.originalName}
                className="max-h-[70vh] mx-auto rounded-lg"
              />
            ) : preview.isPdf ? (
              <iframe
                title={preview.originalName}
                src={previewUrl(preview.id)}
                className="w-full h-[70vh] rounded-lg border border-slate-200"
              />
            ) : preview.isVideo ? (
              <video
                src={previewUrl(preview.id)}
                controls
                className="w-full max-h-[70vh] rounded-lg"
              />
            ) : (
              <p className="text-sm text-slate-600 py-8 text-center">
                Preview not available for this file type.{' '}
                <a className="text-indigo-600 underline" href={downloadUrl(preview.id)}>
                  Download instead
                </a>
              </p>
            )}
          </div>
        </div>
      )}

      <footer className="text-center text-xs text-slate-400 py-8">
        File Uploader · Made simple · No Docker · Local folder storage
      </footer>
    </div>
  );
}
