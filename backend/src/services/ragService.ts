/**
 * ═══════════════════════════════════════════════════════════════════
 *  RAG SERVICE — Retrieval-Augmented Generation (Pure TypeScript)
 * ═══════════════════════════════════════════════════════════════════
 *
 *  WHAT IT DOES:
 *  Lets you upload text documents → chunks them → creates embeddings
 *  using Ollama → stores them in memory → retrieves relevant chunks
 *  when the agent needs to answer a question.
 *
 *  THREE COMPONENTS:
 *
 *  1. CHUNKER
 *     Splits large text into smaller overlapping pieces.
 *     Why overlap? So that if a sentence spans two chunks, both chunks
 *     contain it. Without overlap, you might cut right through an
 *     important sentence and lose context.
 *
 *     Example with chunkSize=10, overlap=3:
 *     "Hello world, this is a test document"
 *     Chunk 1: "Hello worl"
 *     Chunk 2: "orl, this "    ← "orl" overlaps from chunk 1
 *     Chunk 3: "is is a te"   ← "is " overlaps from chunk 2
 *
 *  2. EMBEDDER
 *     Converts text into a vector (array of numbers) using Ollama.
 *     Ollama runs a model like "nomic-embed-text" locally.
 *     Similar texts → similar vectors (close in vector space).
 *     "What's the weather?" and "Tell me the temperature" → close vectors
 *     "What's the weather?" and "Football scores" → distant vectors
 *
 *  3. VECTOR STORE (In-Memory)
 *     Stores all chunk vectors in a Map. On search:
 *     - Embed the query → get a query vector
 *     - Compare query vector to ALL chunk vectors using cosine similarity
 *     - Return top-K most similar chunks
 *
 *  COSINE SIMILARITY:
 *     Measures the angle between two vectors (not the distance).
 *     Range: -1 (opposite) to +1 (identical).
 *     Formula: cos(θ) = (A · B) / (|A| × |B|)
 *     where A · B = sum of (a_i × b_i) for each dimension
 *     and |A| = sqrt(sum of a_i²)
 *
 *  WHY IN-MEMORY?
 *     For a portfolio project, this is perfect — simple, fast, no
 *     external database needed. In production you'd use Pinecone,
 *     Weaviate, or pgvector. The interface is the same.
 * ═══════════════════════════════════════════════════════════════════
 */

import { Ollama } from 'ollama';

// ─── Configuration ────────────────────────────────────────────────
const CHUNK_SIZE = 500;        // characters per chunk
const CHUNK_OVERLAP = 50;      // overlap between consecutive chunks
const TOP_K = 3;               // how many chunks to return on search
const EMBEDDING_MODEL = 'nomic-embed-text';  // local Ollama embedding model

// ─── Types ────────────────────────────────────────────────────────

/** A single chunk of text with its vector embedding */
interface VectorChunk {
    id: string;           // unique ID: "docId_chunkIndex"
    docId: string;        // which document this chunk belongs to
    text: string;         // the actual text content
    vector: number[];     // the embedding vector (array of floats)
}

/** Metadata about an ingested document */
export interface RagDocument {
    id: string;
    title: string;
    chunkCount: number;
    characterCount: number;
    createdAt: string;
}

/** A search result returned to the agent */
export interface RagSearchResult {
    text: string;
    score: number;        // cosine similarity (0 to 1)
    docId: string;
}

// ─── The RAG Service Class ────────────────────────────────────────

class RagService {
    private ollama: Ollama;
    private vectorStore = new Map<string, VectorChunk>();  // chunkId → VectorChunk
    private documents = new Map<string, RagDocument>();     // docId → metadata

    constructor() {
        const host = process.env.OLLAMA_HOST || 'http://localhost:11434';
        this.ollama = new Ollama({ host });
        console.log(`[RAG] Initialized with embedding model: ${EMBEDDING_MODEL}`);
    }

    // ─── 1. CHUNKER ──────────────────────────────────────────────

    /**
     * splitIntoChunks() — Splits text into overlapping chunks.
     *
     * Algorithm:
     *   - Start at position 0
     *   - Take CHUNK_SIZE characters → that's one chunk
     *   - Move forward by (CHUNK_SIZE - OVERLAP) characters
     *   - Repeat until end of text
     *
     * The overlap ensures continuity between chunks.
     */
    private splitIntoChunks(text: string): string[] {
        const chunks: string[] = [];
        let start = 0;

        while (start < text.length) {
            // Take a slice of CHUNK_SIZE characters
            const end = Math.min(start + CHUNK_SIZE, text.length);
            const chunk = text.slice(start, end).trim();

            if (chunk.length > 0) {
                chunks.push(chunk);
            }

            // Move forward, but not by the full chunk size — leave OVERLAP
            // characters so the next chunk starts with some repeated context
            start += CHUNK_SIZE - CHUNK_OVERLAP;
        }

        return chunks;
    }

    // ─── 2. EMBEDDER ─────────────────────────────────────────────

    /**
     * embed() — Convert text to a vector using Ollama.
     *
     * Calls the local Ollama server with the embedding model.
     * The model (nomic-embed-text) returns a 768-dimensional vector.
     * This vector captures the "meaning" of the text in number form.
     */
    private async embed(text: string): Promise<number[]> {
        const response = await this.ollama.embeddings({
            model: EMBEDDING_MODEL,
            prompt: text,
        });
        return response.embedding;
    }

    // ─── 3. VECTOR STORE ─────────────────────────────────────────

    /**
     * cosineSimilarity() — Measures how similar two vectors are.
     *
     * Math breakdown:
     *   dotProduct = a[0]*b[0] + a[1]*b[1] + ... + a[n]*b[n]
     *   magnitudeA = sqrt(a[0]² + a[1]² + ... + a[n]²)
     *   magnitudeB = sqrt(b[0]² + b[1]² + ... + b[n]²)
     *   similarity = dotProduct / (magnitudeA × magnitudeB)
     *
     * Returns a number between -1 and 1:
     *   1.0 = identical meaning
     *   0.0 = completely unrelated
     *  -1.0 = opposite meaning
     */
    private cosineSimilarity(a: number[], b: number[]): number {
        let dotProduct = 0;
        let magnitudeA = 0;
        let magnitudeB = 0;

        for (let i = 0; i < a.length; i++) {
            dotProduct += a[i] * b[i];     // multiply corresponding elements
            magnitudeA += a[i] * a[i];     // square each element of A
            magnitudeB += b[i] * b[i];     // square each element of B
        }

        magnitudeA = Math.sqrt(magnitudeA);  // take the square root
        magnitudeB = Math.sqrt(magnitudeB);

        // Guard against division by zero (empty vectors)
        if (magnitudeA === 0 || magnitudeB === 0) return 0;

        return dotProduct / (magnitudeA * magnitudeB);
    }

    // ─── PUBLIC API ──────────────────────────────────────────────

    /**
     * ingest() — Add a document to the knowledge base.
     *
     * Flow:
     *   1. Generate a unique document ID
     *   2. Split the text into overlapping chunks
     *   3. Embed each chunk (convert text → vector)
     *   4. Store each chunk + vector in the vector store
     *   5. Save document metadata
     *
     * This is the "indexing" phase of RAG.
     */
    async ingest(title: string, content: string): Promise<RagDocument> {
        const docId = `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

        // Step 1: Chunk the document
        const chunks = this.splitIntoChunks(content);
        console.log(`[RAG] Ingesting "${title}": ${chunks.length} chunks`);

        // Step 2: Embed each chunk and store
        for (let i = 0; i < chunks.length; i++) {
            const vector = await this.embed(chunks[i]);
            const chunkId = `${docId}_chunk_${i}`;

            this.vectorStore.set(chunkId, {
                id: chunkId,
                docId,
                text: chunks[i],
                vector,
            });
        }

        // Step 3: Save metadata
        const doc: RagDocument = {
            id: docId,
            title,
            chunkCount: chunks.length,
            characterCount: content.length,
            createdAt: new Date().toISOString(),
        };
        this.documents.set(docId, doc);

        console.log(`[RAG] Ingestion complete: ${docId} (${chunks.length} vectors stored)`);
        return doc;
    }

    /**
     * search() — Find the most relevant chunks for a query.
     *
     * Flow:
     *   1. Embed the query → get a query vector
     *   2. Compare the query vector to EVERY stored chunk vector
     *      using cosine similarity
     *   3. Sort by similarity (highest first)
     *   4. Return top-K results
     *
     * This is the "retrieval" phase of RAG.
     */
    async search(query: string, topK: number = TOP_K): Promise<RagSearchResult[]> {
        if (this.vectorStore.size === 0) {
            return [];  // no documents ingested yet
        }

        // Step 1: Embed the query
        const queryVector = await this.embed(query);

        // Step 2: Score every chunk against the query
        const scored: { chunk: VectorChunk; score: number }[] = [];

        for (const chunk of this.vectorStore.values()) {
            const score = this.cosineSimilarity(queryVector, chunk.vector);
            scored.push({ chunk, score });
        }

        // Step 3: Sort descending by score and take top-K
        scored.sort((a, b) => b.score - a.score);

        return scored.slice(0, topK).map(({ chunk, score }) => ({
            text: chunk.text,
            score: Math.round(score * 1000) / 1000,  // round to 3 decimal places
            docId: chunk.docId,
        }));
    }

    /**
     * getDocuments() — List all ingested documents.
     */
    getDocuments(): RagDocument[] {
        return Array.from(this.documents.values());
    }

    /**
     * deleteDocument() — Remove a document and all its chunks.
     */
    deleteDocument(docId: string): boolean {
        if (!this.documents.has(docId)) return false;

        // Remove all chunks belonging to this document
        for (const [chunkId, chunk] of this.vectorStore) {
            if (chunk.docId === docId) {
                this.vectorStore.delete(chunkId);
            }
        }

        this.documents.delete(docId);
        console.log(`[RAG] Deleted document: ${docId}`);
        return true;
    }

    /**
     * getStats() — Return store statistics.
     */
    getStats() {
        return {
            documentCount: this.documents.size,
            chunkCount: this.vectorStore.size,
            embeddingModel: EMBEDDING_MODEL,
        };
    }
}

// ─── Singleton export ─────────────────────────────────────────────
export default new RagService();
