import React, { useState, useRef, useEffect } from 'react'
import { Send, Loader2, Bot, User, Trash2, BookOpen } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { sendChat, clearHistory } from '../api'
import { v4 as uuidv4 } from 'uuid'

const SESSION_KEY = 'rag_session_id'

function getSession() {
  let id = localStorage.getItem(SESSION_KEY)
  if (!id) {
    id = uuidv4()
    localStorage.setItem(SESSION_KEY, id)
  }
  return id
}

function SourceBadge({ source }) {
  const pct = Math.round(source.similarity * 100)
  return (
    <div className="flex items-center gap-1.5 bg-slate-700 rounded px-2 py-1 text-xs text-slate-300">
      <BookOpen size={11} className="text-indigo-400" />
      <span className="truncate max-w-[120px]">{source.filename}</span>
      <span className="text-indigo-400 font-medium">{pct}%</span>
    </div>
  )
}

function Message({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${isUser ? 'bg-indigo-600' : 'bg-slate-700'}`}>
        {isUser
          ? <User size={15} />
          : <Bot size={15} className="text-indigo-400" />}
      </div>
      <div className={`max-w-[75%] flex flex-col gap-1 ${isUser ? 'items-end' : 'items-start'}`}>
        <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed prose prose-invert prose-sm max-w-none
          ${isUser
            ? 'bg-indigo-600 text-white rounded-tr-sm'
            : 'bg-slate-800 text-slate-100 rounded-tl-sm'}`}>
          <ReactMarkdown>{msg.content}</ReactMarkdown>
        </div>
        {msg.sources && msg.sources.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-1">
            {msg.sources.map((s, i) => <SourceBadge key={i} source={s} />)}
          </div>
        )}
      </div>
    </div>
  )
}

export default function ChatWindow({ hasDocuments }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sessionId] = useState(getSession)
  const bottomRef = useRef()
  const textareaRef = useRef()

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const handleSend = async () => {
    const q = input.trim()
    if (!q || loading) return
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: q }])
    setLoading(true)
    try {
      const res = await sendChat(q, sessionId)
      const { answer, sources } = res.data.data
      setMessages(prev => [...prev, { role: 'assistant', content: answer, sources }])
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '⚠️ Error: ' + (err.response?.data?.detail || 'Something went wrong.')
      }])
    } finally {
      setLoading(false)
    }
  }

  const handleClear = async () => {
    if (!confirm('Clear chat history?')) return
    try {
      await clearHistory(sessionId)
      setMessages([])
    } catch { }
  }

  const onKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950">

      {/* Top Bar */}
      <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-white flex items-center gap-2">
            <Bot size={20} className="text-indigo-400" />
            RAG Document Q&A
          </h1>
          <p className="text-xs text-slate-500">Powered by Groq LLM + pgvector semantic search</p>
        </div>
        {messages.length > 0 && (
          <button
            onClick={handleClear}
            className="flex items-center gap-1.5 text-slate-500 hover:text-red-400 text-xs transition"
          >
            <Trash2 size={13} /> Clear
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto scrollbar-hide px-6 py-6 space-y-5">
        {messages.length === 0 && (
          <div className="text-center mt-20">
            <Bot size={48} className="mx-auto text-slate-700 mb-4" />
            <p className="text-slate-400 font-medium">
              {hasDocuments
                ? 'Ask anything about your documents'
                : 'Upload a document to get started'}
            </p>
            <p className="text-slate-600 text-sm mt-1">
              {hasDocuments
                ? 'Answers are grounded in your uploaded files with source citations'
                : 'Supports PDF and TXT files up to 10MB'}
            </p>
          </div>
        )}

        {messages.map((msg, i) => <Message key={i} msg={msg} />)}

        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center shrink-0">
              <Bot size={15} className="text-indigo-400" />
            </div>
            <div className="bg-slate-800 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center">
              <Loader2 size={16} className="animate-spin text-indigo-400" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-6 py-4 border-t border-slate-800">
        <div className="flex gap-3 items-end">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={onKey}
            placeholder={
              hasDocuments
                ? 'Ask a question about your documents...'
                : 'Upload a document first...'
            }
            disabled={!hasDocuments || loading}
            rows={1}
            className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 resize-none focus:outline-none focus:border-indigo-500 disabled:opacity-40 transition"
            style={{ maxHeight: '120px' }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || loading || !hasDocuments}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white p-3 rounded-xl transition shrink-0"
          >
            {loading
              ? <Loader2 size={18} className="animate-spin" />
              : <Send size={18} />}
          </button>
        </div>
        <p className="text-xs text-slate-600 mt-2">
          Press Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  )
}
