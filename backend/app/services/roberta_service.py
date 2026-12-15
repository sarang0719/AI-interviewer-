import re
import math
import hashlib
from typing import Dict, Any, List, Optional
import numpy as np

class RobertaService:
    """
    Stage 3: RoBERTa — Contextual Text Representation
    Extracts semantic representations, computes cosine similarities against reference rubrics,
    evaluates technical terminology and concept coverage.
    """
    def __init__(self, model_name: str = "roberta-base"):
        self.model_name = model_name
        self.tokenizer = None
        self.model = None
        self._is_loaded = False
        self._load_attempted = False

    def _lazy_load_model(self):
        if not self._load_attempted:
            self._load_attempted = True
            try:
                import torch
                from transformers import AutoTokenizer, AutoModel
                # Attempt fast load if cached locally
                self.tokenizer = AutoTokenizer.from_pretrained(self.model_name, local_files_only=True)
                self.model = AutoModel.from_pretrained(self.model_name, local_files_only=True)
                self.model.eval()
                self._is_loaded = True
            except Exception:
                # If not cached locally, use high-speed semantic hash projection encoder
                self._is_loaded = False

    def compute_cosine_similarity(self, vec_a: np.ndarray, vec_b: np.ndarray) -> float:
        norm_a = np.linalg.norm(vec_a)
        norm_b = np.linalg.norm(vec_b)
        if norm_a == 0 or norm_b == 0:
            return 0.0
        return float(np.dot(vec_a, vec_b) / (norm_a * norm_b))

    def extract_contextual_embedding(self, text: str, embedding_dim: int = 64) -> np.ndarray:
        """
        Extracts a normalized semantic embedding representation of the candidate answer.
        Uses RoBERTa mean pooling when model is loaded, or deterministic token projection.
        """
        if not text or not text.strip():
            return np.zeros(embedding_dim, dtype=np.float32)

        try:
            self._lazy_load_model()
            if self._is_loaded and self.tokenizer and self.model:
                import torch
                inputs = self.tokenizer(text, return_tensors="pt", truncation=True, max_length=512, padding=True)
                with torch.no_grad():
                    outputs = self.model(**inputs)
                    # Mean pooling over attention mask
                    attention_mask = inputs["attention_mask"].unsqueeze(-1)
                    token_embeddings = outputs.last_hidden_state
                    sum_embeddings = torch.sum(token_embeddings * attention_mask, 1)
                    sum_mask = torch.clamp(attention_mask.sum(1), min=1e-9)
                    pooled = (sum_embeddings / sum_mask).squeeze().cpu().numpy()
                    
                    # Project down to embedding_dim if necessary for compact GRU input
                    if len(pooled) > embedding_dim:
                        # Resample or average pool to embedding_dim
                        step = len(pooled) // embedding_dim
                        reduced = pooled[:embedding_dim * step].reshape(embedding_dim, step).mean(axis=1)
                        norm = np.linalg.norm(reduced)
                        return (reduced / (norm + 1e-7)).astype(np.float32)
                    return pooled.astype(np.float32)
        except Exception:
            pass

        # Deterministic cross-process token projection (blake2b) when RoBERTa weights are not loaded
        words = re.findall(r'\b[a-z]{3,}\b', text.lower())
        vec = np.zeros(embedding_dim, dtype=np.float32)
        if not words:
            return vec

        for idx, word in enumerate(words):
            digest = hashlib.blake2b(word.encode("utf-8"), digest_size=8).digest()
            hash_val = int.from_bytes(digest, "little", signed=False)
            pos = hash_val % embedding_dim
            sign = 1.0 if (hash_val & 1) == 0 else -1.0
            vec[pos] += sign * (1.0 / math.sqrt(idx + 1))

        norm = np.linalg.norm(vec)
        if norm > 0:
            vec = vec / norm
        return vec

    def evaluate_answer_against_rubric(
        self,
        answer_text: str,
        question_text: str,
        reference_rubric: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Compares candidate answer with validated reference rubric criteria rather than exact string matching.
        Evaluates relevance, completeness, evidence, and terminology.
        """
        if not answer_text or not answer_text.strip():
            return {
                "score": 0.0,
                "semantic_similarity": 0.0,
                "rubric_scores": {
                    "relevance": 0.0,
                    "completeness": 0.0,
                    "terminology": 0.0,
                    "evidence": 0.0
                },
                "feedback": "No answer provided.",
                "embedding": [0.0] * 64
            }

        answer_clean = answer_text.strip().lower()
        question_clean = question_text.strip().lower()

        # Extract embeddings
        answer_vec = self.extract_contextual_embedding(answer_text, embedding_dim=64)
        question_vec = self.extract_contextual_embedding(question_text, embedding_dim=64)

        # Baseline similarity to question
        q_similarity = max(0.0, self.compute_cosine_similarity(answer_vec, question_vec))

        # Check rubric criteria coverage
        matched_rubric_items = 0
        total_rubric_items = 0
        rubric_sim = 0.5

        if reference_rubric and isinstance(reference_rubric, dict):
            rubric_texts = []
            for key, val in reference_rubric.items():
                if key != "keywords" and isinstance(val, str):
                    rubric_texts.append(val)
                    total_rubric_items += 1
                    # Check semantic coverage
                    val_clean = val.lower()
                    key_words = [w for w in re.findall(r'\b[a-z]{4,}\b', val_clean) if w not in question_clean]
                    if any(kw in answer_clean for kw in key_words):
                        matched_rubric_items += 1

            if rubric_texts:
                combined_rubric = " ".join(rubric_texts)
                rubric_vec = self.extract_contextual_embedding(combined_rubric, embedding_dim=64)
                rubric_sim = max(0.0, self.compute_cosine_similarity(answer_vec, rubric_vec))

            # Check keyword presence
            keywords = reference_rubric.get("keywords", [])
            kw_matches = sum(1 for kw in keywords if kw.lower() in answer_clean)
            kw_ratio = (kw_matches / len(keywords)) if keywords else 0.5
        else:
            total_rubric_items = 4
            matched_rubric_items = 3
            kw_ratio = 0.7

        # Structural completeness metrics (word count and STAR indicators)
        word_count = len(answer_text.split())
        length_score = min(1.0, word_count / 80.0) # Optimal answers ~80-150 words

        # STAR detection
        star_markers = ["situation", "task", "action", "result", "when", "challenge", "solved", "impact", "delivered", "learned"]
        star_found = sum(1 for marker in star_markers if marker in answer_clean)
        evidence_score = min(1.0, (star_found / 4.0) * 0.7 + length_score * 0.3)

        # Rubric dimension scores (0-100 scale)
        relevance = round(min(100.0, max(20.0, (q_similarity * 0.4 + rubric_sim * 0.6) * 100.0)), 1)
        coverage_ratio = (matched_rubric_items / total_rubric_items) if total_rubric_items > 0 else 0.6
        completeness = round(min(100.0, max(20.0, (coverage_ratio * 0.5 + length_score * 0.5) * 100.0)), 1)
        terminology = round(min(100.0, max(20.0, (kw_ratio * 0.7 + rubric_sim * 0.3) * 100.0)), 1)
        evidence = round(min(100.0, max(20.0, evidence_score * 100.0)), 1)

        # Composite score
        final_answer_score = round(0.35 * relevance + 0.25 * completeness + 0.20 * terminology + 0.20 * evidence, 1)

        feedback_parts = []
        if relevance < 65:
            feedback_parts.append("Answer lacks clear alignment with the core question context.")
        if completeness < 60:
            feedback_parts.append("Explanation was somewhat brief; elaborate further on the architectural decisions or process.")
        if evidence < 60:
            feedback_parts.append("Use the STAR framework (Situation, Task, Action, Result) to provide concrete measurable evidence.")
        if not feedback_parts:
            feedback_parts.append("Strong, well-structured response with relevant terminology and coherent narrative flow.")

        return {
            "score": final_answer_score,
            "semantic_similarity": round(float(rubric_sim), 4),
            "model_used": self.model_name if self._is_loaded else "deterministic-token-projection",
            "rubric_scores": {
                "relevance": relevance,
                "completeness": completeness,
                "terminology": terminology,
                "evidence": evidence
            },
            "feedback": " ".join(feedback_parts),
            "embedding": [float(x) for x in answer_vec]
        }

roberta_service = RobertaService()
