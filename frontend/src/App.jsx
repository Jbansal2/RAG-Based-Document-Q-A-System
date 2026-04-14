import React, { useState, useEffect } from 'react'
import Sidebar from './components/Sidebar'
import ChatWindow from './components/ChatWindow'
import { listDocuments } from './api'

export default function App() {
  const [documents, setDocuments] = useState([])

  const fetchDocs = async () => {
    try {
      const res = await listDocuments()
      setDocuments(res.data)
    } catch { }
  }

  useEffect(() => { fetchDocs() }, [])

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar documents={documents} onDocsChange={fetchDocs} />
      <ChatWindow hasDocuments={documents.length > 0} />
    </div>
  )
}
