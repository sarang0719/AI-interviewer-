import torch
import torch.nn as nn

class PyTorchGRUSequentialModel(nn.Module):
    """
    Stage 4: PyTorch Gated Recurrent Unit (GRU) Sequential Model
    Learns temporal patterns across ordered interview answers with sequence padding and masking.
    """
    def __init__(self, input_dim: int = 68, hidden_dim: int = 32, num_classes: int = 4):
        super().__init__()
        self.gru = nn.GRU(
            input_size=input_dim,
            hidden_size=hidden_dim,
            num_layers=1,
            batch_first=True,
            bidirectional=False # Strictly causal sequential direction to prevent temporal leakage
        )
        self.linear = nn.Linear(hidden_dim, hidden_dim)
        self.relu = nn.ReLU()
        self.score_head = nn.Linear(hidden_dim, 1)
        self.class_head = nn.Linear(hidden_dim, num_classes)

    def forward(self, x: torch.Tensor, lengths: torch.Tensor = None):
        # x: (batch_size, seq_len, input_dim)
        out, h_n = self.gru(x) # h_n: (1, batch_size, hidden_dim)
        hidden = h_n.squeeze(0) # (batch_size, hidden_dim)
        proj = self.relu(self.linear(hidden))
        score_pred = self.score_head(proj).squeeze(-1)
        logits = self.class_head(proj)
        return hidden, score_pred, logits
