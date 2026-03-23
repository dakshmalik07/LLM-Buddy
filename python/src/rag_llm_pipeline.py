"""
RAG + LLM Integration Pipeline

Connects the existing ChromaDB vector store retrieval pipeline with a
locally running LLM (Mistral via Ollama) to create a complete
question-answering system over resume PDFs.

Usage (standalone):
    cd /home/user/Documents/demo/ai-prac/python
    uv run python src/rag_llm_pipeline.py

Usage (in notebook — paste into a cell after the RAG retriever setup):
    from src.rag_llm_pipeline import OllamaLLM, RAGPipeline
    llm = OllamaLLM()
    pipeline = RAGPipeline(rag_retriever, llm)
    result = pipeline.query("What are Daksh Malik's technical skills?")
    print(result["answer"])
"""

import json
import requests
from typing import List, Dict, Any, Optional


# ──────────────────────────────────────────────────────
#  1. Ollama LLM Wrapper
# ──────────────────────────────────────────────────────

class OllamaLLM:
    """Wrapper around a locally running Ollama model (default: Mistral)."""

    def __init__(
        self,
        model_name: str = "mistral:latest",
        base_url: str = "http://localhost:11434",
        temperature: float = 0.3,
        max_tokens: int = 1024,
    ):
        self.model_name = model_name
        self.base_url = base_url.rstrip("/")
        self.temperature = temperature
        self.max_tokens = max_tokens
        self._check_connection()

    # -- health check ------------------------------------------------
    def _check_connection(self):
        """Verify Ollama is reachable and the model is available."""
        try:
            resp = requests.get(f"{self.base_url}/api/tags", timeout=5)
            resp.raise_for_status()
            models = [m["name"] for m in resp.json().get("models", [])]
            print(f"✅ Ollama is running  |  Available models: {models}")

            if self.model_name not in models:
                print(f"⚠️  Model '{self.model_name}' not found — "
                      f"will attempt to use it anyway (Ollama may auto-pull).")
        except requests.ConnectionError:
            print("❌ Cannot reach Ollama at "
                  f"{self.base_url}. Is it running?  (ollama serve)")
            raise

    # -- generate response -------------------------------------------
    def generate(self, prompt: str) -> str:
        """
        Send a prompt to the Ollama API and return the full response text.

        Uses the /api/generate endpoint with streaming disabled for
        simplicity.
        """
        payload = {
            "model": self.model_name,
            "prompt": prompt,
            "stream": False,
            "options": {
                "temperature": self.temperature,
                "num_predict": self.max_tokens,
            },
        }

        try:
            print(f"🤖 Sending prompt to {self.model_name} …")
            resp = requests.post(
                f"{self.base_url}/api/generate",
                json=payload,
                timeout=120,
            )
            resp.raise_for_status()
            data = resp.json()
            response_text = data.get("response", "")
            print(f"✅ LLM responded  ({len(response_text)} chars)")
            return response_text

        except requests.exceptions.Timeout:
            print("⏰ Request timed out — the model may still be loading.")
            raise
        except Exception as e:
            print(f"❌ LLM generation error: {e}")
            raise


# ──────────────────────────────────────────────────────
#  2. RAG Pipeline — Retriever → Context → LLM
# ──────────────────────────────────────────────────────

class RAGPipeline:
    """
    End-to-end RAG pipeline:
      1. Retrieve relevant chunks from ChromaDB via RAGRetriever
      2. Build a context string from retrieved documents
      3. Construct a grounded prompt
      4. Call the local LLM and return a structured result
    """

    SYSTEM_TEMPLATE = (
        "You are a helpful assistant that answers questions about "
        "candidates based ONLY on the provided resume context.\n\n"
        "Rules:\n"
        "1. Only use information from the CONTEXT below.\n"
        "2. If the context does not contain the answer, say "
        "\"I don't have enough information to answer that.\"\n"
        "3. Cite which candidate(s) the information comes from.\n"
        "4. Be concise and factual.\n"
    )

    def __init__(self, retriever, llm: OllamaLLM, top_k: int = 5):
        """
        Args:
            retriever: A RAGRetriever instance (from pdf_loader notebook)
            llm:       An OllamaLLM instance
            top_k:     Number of chunks to retrieve per query
        """
        self.retriever = retriever
        self.llm = llm
        self.top_k = top_k

    # -- helpers -----------------------------------------------------
    @staticmethod
    def build_context(retrieved_docs: List[Dict[str, Any]]) -> str:
        """Format retrieved chunks into a numbered context block."""
        if not retrieved_docs:
            return "No relevant documents found."

        parts: list[str] = []
        for doc in retrieved_docs:
            candidate = doc["metadata"].get("candidate_name", "Unknown")
            score = doc.get("similarity_score", 0)
            parts.append(
                f"[Source: {candidate} | Score: {score}]\n"
                f"{doc['content']}"
            )
        return "\n\n---\n\n".join(parts)

    def build_prompt(self, query: str, context: str) -> str:
        """Assemble the final prompt sent to the LLM."""
        return (
            f"{self.SYSTEM_TEMPLATE}\n"
            f"CONTEXT:\n{context}\n\n"
            f"QUESTION: {query}\n\n"
            f"ANSWER:"
        )

    # -- main entry point --------------------------------------------
    def query(
        self,
        question: str,
        top_k: Optional[int] = None,
        score_threshold: float = 0.0,
    ) -> Dict[str, Any]:
        """
        Full RAG pipeline execution.

        Args:
            question:        Natural-language question
            top_k:           Override the default number of chunks to retrieve
            score_threshold: Minimum similarity score to keep a chunk

        Returns:
            dict with keys: question, answer, sources, num_sources
        """
        k = top_k or self.top_k

        # Step 1 — Retrieve
        retrieved_docs = self.retriever.retrieve(
            query=question,
            top_k=k,
            score_threshold=score_threshold,
        )

        # Step 2 — Build context
        context = self.build_context(retrieved_docs)

        # Step 3 — Build prompt
        prompt = self.build_prompt(question, context)

        # Step 4 — Generate answer
        answer = self.llm.generate(prompt)

        # Step 5 — Build structured result
        sources = [
            {
                "candidate": d["metadata"].get("candidate_name", "Unknown"),
                "score": d.get("similarity_score", 0),
                "snippet": d["content"][:200],
            }
            for d in retrieved_docs
        ]

        return {
            "question": question,
            "answer": answer.strip(),
            "sources": sources,
            "num_sources": len(sources),
        }


# ──────────────────────────────────────────────────────
#  3. Pretty-printing helper
# ──────────────────────────────────────────────────────

def print_result(result: Dict[str, Any]) -> None:
    """Display a RAG pipeline result in a readable format."""
    print("=" * 70)
    print(f"❓ QUESTION: {result['question']}")
    print("=" * 70)
    print(f"\n💡 ANSWER:\n{result['answer']}\n")
    print("-" * 70)
    print(f"📚 Sources used: {result['num_sources']}")
    for i, src in enumerate(result["sources"], 1):
        print(f"  [{i}] {src['candidate']}  (score: {src['score']})")
        print(f"      {src['snippet'][:120]}…")
    print("=" * 70)


# ──────────────────────────────────────────────────────
#  4. Standalone demo
# ──────────────────────────────────────────────────────

def run_demo():
    """
    Run the full pipeline from scratch (re-uses the persisted ChromaDB
    vector store created in the notebook).  Meant for `python -m` /
    direct execution.
    """
    import sys, os, numpy as np
    from pathlib import Path

    # -- make sure imports from notebook code work --------------------
    notebook_dir = Path(__file__).resolve().parent.parent / "notebook"
    sys.path.insert(0, str(notebook_dir))

    from sentence_transformers import SentenceTransformer
    import chromadb

    # -- Embedding manager (same model as notebook) -------------------
    print("\n📦 Loading embedding model …")
    embed_model = SentenceTransformer("all-MiniLM-L6-v2")

    class _SimpleEmbeddingManager:
        """Minimal stand-in so we don't re-import the whole notebook."""
        def __init__(self, model):
            self.model = model
        def generate_embeddings(self, texts):
            return self.model.encode(texts, show_progress_bar=False)

    emb_mgr = _SimpleEmbeddingManager(embed_model)

    # -- Connect to the persisted ChromaDB ----------------------------
    persist_dir = str(Path(__file__).resolve().parent.parent / "data" / "vector_store")
    print(f"📂 Opening vector store at {persist_dir}")
    client = chromadb.PersistentClient(path=persist_dir)
    collection = client.get_collection("pdf_documents")
    print(f"   Collection has {collection.count()} documents")

    # -- Build a lightweight retriever --------------------------------
    class _SimpleRetriever:
        def __init__(self, collection, emb_mgr):
            self.collection = collection
            self.emb_mgr = emb_mgr

        def retrieve(self, query, top_k=5, score_threshold=0.0):
            qe = self.emb_mgr.generate_embeddings([query])[0]
            results = self.collection.query(
                query_embeddings=[qe.tolist()],
                n_results=top_k,
                include=["documents", "metadatas", "distances"],
            )
            docs = []
            if results["documents"] and results["documents"][0]:
                for doc_id, doc, meta, dist in zip(
                    results["ids"][0],
                    results["documents"][0],
                    results["metadatas"][0],
                    results["distances"][0],
                ):
                    sim = 1 - dist
                    if sim >= score_threshold:
                        docs.append({
                            "id": doc_id,
                            "content": doc,
                            "metadata": meta,
                            "similarity_score": round(sim, 4),
                            "distance": dist,
                            "rank": len(docs) + 1,
                        })
            print(f"Retrieved {len(docs)} documents for: '{query}'")
            return docs

    retriever = _SimpleRetriever(collection, emb_mgr)

    # -- LLM + Pipeline -----------------------------------------------
    llm = OllamaLLM(model_name="mistral:latest")
    pipeline = RAGPipeline(retriever, llm, top_k=5)

    # -- Ask some questions -------------------------------------------
    questions = [
        "What are Daksh Malik's technical skills?",
        "Tell me about Devanshu Kansal's work experience",
        "Who has experience with Docker and Kafka?",
    ]

    for q in questions:
        result = pipeline.query(q)
        print_result(result)
        print("\n")


if __name__ == "__main__":
    run_demo()
