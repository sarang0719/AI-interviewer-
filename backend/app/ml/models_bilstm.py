import torch
import torch.nn as nn

class BiLSTMModel(nn.Module):
    """
    Baseline 3: Pure Bidirectional LSTM Architecture
    Processes answer feature sequences bidirectionally without CNN feature extraction.
    """
    def __init__(self, input_dim: int = 68, hidden_dim: int = 32, num_classes: int = 4):
        super().__init__()
        self.bilstm = nn.LSTM(
            input_size=input_dim,
            hidden_size=hidden_dim,
            num_layers=1,
            batch_first=True,
            bidirectional=True
        )
        self.fc_regressor = nn.Sequential(
            nn.Linear(hidden_dim * 2, 32),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(32, 1)
        )
        self.fc_classifier = nn.Sequential(
            nn.Linear(hidden_dim * 2, 32),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(32, num_classes)
        )

    def forward(self, x: torch.Tensor):
        # x shape: (batch_size, seq_len, input_dim)
        lstm_out, _ = self.bilstm(x)
        # Average pooling over sequence length
        pooled = torch.mean(lstm_out, dim=1)
        score_pred = self.fc_regressor(pooled).squeeze(-1)
        class_logits = self.fc_classifier(pooled)
        return score_pred, class_logits
