import React, { useState, useEffect } from 'react';
import { RagDocument } from '../types/research';
import { ingestRagDocument, getRagDocuments, deleteRagDocument } from '../lib/api';

/**
 * RagPanel — Document upload + management for the RAG knowledge base.
 *
 * Users can:
 *   1. Paste text content with a title → gets chunked and embedded
 *   2. See all ingested documents with stats
 *   3. Delete documents from the knowledge base
 */

const RagPanel: React.FC = () => {
    const [docs, setDocs] = useState<RagDocument[]>([]);
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [isIngesting, setIsIngesting] = useState(false);
    const [message, setMessage] = useState('');

    const fetchDocs = async () => {
        try {
            const res = await getRagDocuments();
            setDocs(res.data.documents);
        } catch {
            // silent
        }
    };

    useEffect(() => { fetchDocs(); }, []);

    const handleIngest = async () => {
        if (!title.trim() || !content.trim()) return;
        setIsIngesting(true);
        setMessage('');

        try {
            const res = await ingestRagDocument(title.trim(), content.trim());
            setMessage(`✅ ${res.message}`);
            setTitle('');
            setContent('');
            fetchDocs();
        } catch (err: any) {
            setMessage(`❌ ${err?.response?.data?.error || 'Ingestion failed'}`);
        } finally {
            setIsIngesting(false);
        }
    };

    const handleDelete = async (id: string) => {
        try {
            await deleteRagDocument(id);
            setDocs(prev => prev.filter(d => d.id !== id));
        } catch {
            // silent
        }
    };

    return (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <h3 className="text-sm font-semibold text-white/80 mb-3">📚 Knowledge Base</h3>

            {/* Upload form */}
            <div className="space-y-2 mb-4">
                <input
                    type="text"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder="Document title..."
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/30 outline-none focus:border-indigo-500/50"
                />
                <textarea
                    value={content}
                    onChange={e => setContent(e.target.value)}
                    placeholder="Paste document content here..."
                    rows={4}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/30 outline-none focus:border-indigo-500/50 resize-none"
                />
                <button
                    onClick={handleIngest}
                    disabled={isIngesting || !title.trim() || !content.trim()}
                    className="w-full px-3 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                    {isIngesting ? '⏳ Chunking & Embedding...' : '📥 Ingest Document'}
                </button>
                {message && (
                    <p className="text-xs text-white/60">{message}</p>
                )}
            </div>

            {/* Document list */}
            {docs.length > 0 && (
                <div className="space-y-2">
                    <p className="text-xs text-white/40 font-semibold">Ingested Documents ({docs.length})</p>
                    {docs.map(doc => (
                        <div key={doc.id} className="flex items-center justify-between rounded-lg bg-white/5 border border-white/10 px-3 py-2">
                            <div>
                                <p className="text-xs font-semibold text-white/80">{doc.title}</p>
                                <p className="text-xs text-white/40">{doc.chunkCount} chunks · {doc.characterCount} chars</p>
                            </div>
                            <button
                                onClick={() => handleDelete(doc.id)}
                                className="text-xs text-red-400/60 hover:text-red-400 transition-colors"
                            >
                                ✕
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {docs.length === 0 && (
                <p className="text-xs text-white/30 text-center py-2">No documents yet. Upload content above.</p>
            )}
        </div>
    );
};

export default RagPanel;
