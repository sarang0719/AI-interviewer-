import torch
import torch.nn as nn

class CNNBiLSTMModel(nn.Module):
    """
    Baseline 1: CNN-BiLSTM Architecture
    Applies 1D Convolution over input feature sequences to capture local n-gram patterns,
    followed by a Bidirectional LSTM layer for bidirectional temporal context.
    """
    def __init__(self, input_dim: int = 68, cnn_out_channels: int = 32, lstm_hidden: int = 32, num_classes: int = 4):
        super().__init__()
        self.conv1d = nn.Conv1d(in_channels=input_dim, out_channels=cnn_out_channels, kernel_size=3, padding=1)
        self.relu = nn.ReLU()
        self.bilstm = nn.LSTM(
            input_size=cnn_out_channels,
            hidden_size=lstm_hidden,
            num_layers=1,
            batch_first=True,
            bidirectional=True
        )
        self.regressor = nn.Sequential(
            nn.Linear(lstm_hidden * 2, 32),
            nn.ReLU(),
            nn.Linear(32, 1)
        )
        self.classifier = nn.Sequential(
            nn.Linear(lstm_hidden * 2, 32),
            nn.ReLU(),
            nn.Linear(32, num_classes)
        )

    def forward(self, x: torch.Tensor):
        # x shape: (batch_size, seq_len, input_dim)
        # Permute for Conv1D: (batch_size, input_dim, seq_len)
        x_perm = x.permute(0, 2, 1)
        conv_out = self.relu(self.conv1d(x_perm))
        # Permute back for LSTM: (batch_size, seq_len, cnn_out_channels)
        lstm_in = conv_out.permute(0, 2, 1)
        lstm_out, _ = self.bilstm(lstm_in)
        # Pool across sequence: max pooling over time
        pooled, _ = torch.max(lstm_out, dim=1)
        score_pred = self.regressor(pooled).squeeze(-1)
        class_logits = self.classifier(pooled)
        return score_pred, class_logits
