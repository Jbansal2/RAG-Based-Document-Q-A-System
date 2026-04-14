import React, { useRef, useState } from 'react'
import { Upload, FileText, Trash2, CheckCircle, Loader2, AlertCircle } from 'lucide-react'
import { uploadDocument, deleteDocument } from '../api'

export default function Sidebar({ documents, onDocsChange }) {
  const inputRef = useRef()
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    setError('')
    setSuccess('')
    setProgress(0)
    try {
      const res = await uploadDocument(file, setProgress)
      setSuccess(`"${res.data.data.filename}" uploaded — ${res.data.data.total_chunks} chunks`)
      onDocsChange()
    } catch (err) {
      setError(err.response?.data?.detail || 'Upload failed')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleDelete = async (id, name) => {
    if (!confirm(`Delete "${name}"?`)) return
    try {
      await deleteDocument(id)
      onDocsChange()
    } catch {
      setError('Delete failed')
    }
  }

  const fmt = (bytes) =>
    bytes > 1024 * 1024
      ? (bytes / 1024 / 1024).toFixed(1) + ' MB'
      : (bytes / 1024).toFixed(0) + ' KB'

  return (
    <div className="w-72 bg-slate-900 border-r border-slate-700 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-slate-700">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <FileText size={20} className="text-indigo-400" />
          Documents
        </h2>
        <p className="text-xs text-slate-400 mt-1">Upload PDF or TXT files</p>
      </div>

      {/* Upload Button */}
      <div className="p-4 border-b border-slate-700">
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.txt"
          className="hidden"
          onChange={handleUpload}
        />
        <button
          onClick={() => inputRef.current.click()}
          disabled={uploading}
          className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium py-2.5 px-4 rounded-lg transition"
        >
          {uploading
            ? <Loader2 size={16} className="animate-spin" />
            : <Upload size={16} />}
          {uploading ? `Uploading ${progress}%` : 'Upload Document'}
        </button>

        {uploading && (
          <div className="mt-2 h-1.5 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        {success && (
          <div className="mt-2 flex items-start gap-1.5 text-emerald-400 text-xs">
            <CheckCircle size={13} className="mt-0.5 shrink-0" />
            {success}
          </div>
        )}
        {error && (
          <div className="mt-2 flex items-start gap-1.5 text-red-400 text-xs">
            <AlertCircle size={13} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}
      </div>

      {/* Document List */}
      <div className="flex-1 overflow-y-auto scrollbar-hide p-2 space-y-1">
        {documents.length === 0 && (
          <p className="text-slate-500 text-xs text-center mt-8 px-4">
            No documents yet. Upload a PDF or TXT to get started.
          </p>
        )}
        {documents.map(doc => (
          <div
            key={doc.id}
            className="flex items-start gap-2 p-2.5 rounded-lg hover:bg-slate-800 group transition"
          >
            <FileText size={15} className="text-indigo-400 mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-slate-200 truncate font-medium">{doc.filename}</p>
              <p className="text-xs text-slate-500">
                {fmt(doc.file_size)} · {doc.total_chunks} chunks
              </p>
            </div>
            <button
              onClick={() => handleDelete(doc.id, doc.filename)}
              className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 transition"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
