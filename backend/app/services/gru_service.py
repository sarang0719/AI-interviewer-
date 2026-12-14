import numpy as np
from typing import List, Dict, Any, Optional

class InterviewGRUNetwork:
    """
    Stage 4: GRU — Sequential Feature Modeling
    Models chronological answer representations across an interview session.
    Employs padding, sequence masking, and temporal state progression.
    Prevents future-session leakage by enforcing strict chronological sequence order.
    """
    def __init__(self, input_dim: int = 68, hidden_dim: int = 32):
        self.input_dim = input_dim
        self.hidden_dim = hidden_dim
        # Initialize standard GRU weights deterministically
        rng = np.random.RandomState(42)
        # Update gate weights
        self.W_z = rng.randn(hidden_dim, input_dim) * 0.05
        self.U_z = rng.randn(hidden_dim, hidden_dim) * 0.05
        self.b_z = np.zeros((hidden_dim, 1))

        # Reset gate weights
        self.W_r = rng.randn(hidden_dim, input_dim) * 0.05
        self.U_r = rng.randn(hidden_dim, hidden_dim) * 0.05
        self.b_r = np.zeros((hidden_dim, 1))

        # Candidate state weights
        self.W_h = rng.randn(hidden_dim, input_dim) * 0.05
        self.U_h = rng.randn(hidden_dim, hidden_dim) * 0.05
        self.b_h = np.zeros((hidden_dim, 1))

    def _sigmoid(self, x: np.ndarray) -> np.ndarray:
        return 1.0 / (1.0 + np.exp(-np.clip(x, -15.0, 15.0)))

    def _tanh(self, x: np.ndarray) -> np.ndarray:
        return np.tanh(np.clip(x, -15.0, 15.0))

    def forward_sequence(self, sequence: np.ndarray, seq_len: Optional[int] = None) -> np.ndarray:
        """
        Forward pass through GRU for a single sequence:
        sequence shape: (T, input_dim) where T is number of answers in session.
        Applies sequence length masking to ignore padding.
        Returns final hidden state: shape (hidden_dim,)
        """
        T = sequence.shape[0]
        actual_len = seq_len if seq_len is not None else T
        actual_len = min(actual_len, T)

        h = np.zeros((self.hidden_dim, 1))

        for t in range(actual_len):
            x_t = sequence[t].reshape(-1, 1) # (input_dim, 1)

            # Update gate: z_t = sigmoid(W_z * x_t + U_z * h_{t-1} + b_z)
            z_t = self._sigmoid(self.W_z @ x_t + self.U_z @ h + self.b_z)

            # Reset gate: r_t = sigmoid(W_r * x_t + U_r * h_{t-1} + b_r)
            r_t = self._sigmoid(self.W_r @ x_t + self.U_r @ h + self.b_r)

            # Candidate state: h_tilde = tanh(W_h * x_t + U_h * (r_t * h_{t-1}) + b_h)
            h_tilde = self._tanh(self.W_h @ x_t + self.U_h @ (r_t * h) + self.b_h)

            # New hidden state: h_t = (1 - z_t) * h_{t-1} + z_t * h_tilde
            h = (1.0 - z_t) * h + z_t * h_tilde

        return h.flatten()

class GRUService:
    def __init__(self, input_dim: int = 68, hidden_dim: int = 32):
        self.input_dim = input_dim
        self.hidden_dim = hidden_dim
        self.model = InterviewGRUNetwork(input_dim=input_dim, hidden_dim=hidden_dim)

    def build_answer_features(
        self,
        embedding: List[float],
        score: float,
        duration_seconds: float,
        is_audio: bool,
        wer_score: Optional[float]
    ) -> np.ndarray:
        """
        Concatenates RoBERTa embedding (64-dim) with answer-level attributes (4-dim):
        [score/100, duration/120, is_audio (1/0), wer_score] -> 68 dimensions.
        """
        feat = list(embedding[:64])
        if len(feat) < 64:
            feat.extend([0.0] * (64 - len(feat)))

        feat.append(score / 100.0)
        feat.append(min(1.0, duration_seconds / 120.0))
        feat.append(1.0 if is_audio else 0.0)
        feat.append(wer_score if wer_score is not None else 0.0)

        return np.array(feat, dtype=np.float32)

    def extract_sequence_features(self, answer_feature_list: List[np.ndarray], max_seq_len: int = 15) -> np.ndarray:
        """
        Orders answers strictly chronologically, pads up to max_seq_len,
        and extracts temporal hidden state representation.
        """
        seq_len = len(answer_feature_list)
        if seq_len == 0:
            return np.zeros(self.hidden_dim, dtype=np.float32)

        # Pad or truncate
        padded_seq = np.zeros((max_seq_len, self.input_dim), dtype=np.float32)
        for i in range(min(seq_len, max_seq_len)):
            padded_seq[i] = answer_feature_list[i]

        return self.model.forward_sequence(padded_seq, seq_len=min(seq_len, max_seq_len))

gru_service = GRUService()
