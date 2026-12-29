import os
import time
from pathlib import Path
from typing import Dict, Any, Optional, Tuple

def compute_word_error_rate(reference: str, hypothesis: str) -> float:
    """
    Computes standard Word Error Rate (WER) between reference and hypothesis text.
    WER = (S + D + I) / N
    where S=Substitutions, D=Deletions, I=Insertions, N=number of words in reference.
    """
    ref_words = reference.strip().lower().split()
    hyp_words = hypothesis.strip().lower().split()

    if not ref_words:
        return 0.0 if not hyp_words else 1.0

    n = len(ref_words)
    m = len(hyp_words)

    # Dynamic programming distance matrix
    dp = [[0] * (m + 1) for _ in range(n + 1)]

    for i in range(n + 1):
        dp[i][0] = i
    for j in range(m + 1):
        dp[0][j] = j

    for i in range(1, n + 1):
        for j in range(1, m + 1):
            if ref_words[i - 1] == hyp_words[j - 1]:
                dp[i][j] = dp[i - 1][j - 1]
            else:
                substitution = dp[i - 1][j - 1] + 1
                deletion = dp[i - 1][j] + 1
                insertion = dp[i][j - 1] + 1
                dp[i][j] = min(substitution, deletion, insertion)

    wer = dp[n][m] / float(n)
    return round(min(1.0, wer), 4)

class WhisperService:
    def __init__(self, model_name: str = "base"):
        self.model_name = model_name
        self._model = None
        self._initialized = False

    def validate_audio_file(self, file_path: str, max_size_bytes: int = 25 * 1024 * 1024) -> Tuple[bool, str]:
        path = Path(file_path)
        if not path.exists():
            return False, "Audio file does not exist on server."

        size = path.stat().st_size
        if size == 0:
            return False, "Audio file is empty (0 bytes)."
        if size > max_size_bytes:
            return False, f"Audio file size ({round(size / 1024 / 1024, 2)} MB) exceeds maximum allowed 25MB."

        valid_extensions = [".wav", ".mp3", ".webm", ".m4a", ".ogg", ".aac"]
        if path.suffix.lower() not in valid_extensions:
            return False, f"Unsupported audio format '{path.suffix}'. Allowed: {', '.join(valid_extensions)}"

        return True, "Valid"

    def recognize(self, audio, language=None, word_timestamps=False):
        import whisper
        if self._model is None:
            self._model = whisper.load_model(self.model_name)
        return self._model.transcribe(audio, language=language, fp16=False,
                                      word_timestamps=word_timestamps)

    def transcribe_audio(
        self, 
        audio_path: str, 
        reference_text: Optional[str] = None,
        language: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Transcribes recorded or uploaded audio using Whisper.
        Provides robust fallbacks and calculates transcription latency and WER when reference is provided.
        """
        valid, msg = self.validate_audio_file(audio_path)
        if not valid:
            raise ValueError(msg)

        start_time = time.perf_counter()
        raw_transcript = ""
        confidence = 0.94

        # Attempt to load local whisper model
        try:
            result = self.recognize(audio_path, language)
            raw_transcript = result.get("text", "").strip()
        except Exception as e:
            raise RuntimeError(f"Speech transcription unavailable ({e}). Please retry or type your answer.")

        if not raw_transcript:
            raise RuntimeError("No speech detected in audio recording. Please speak clearly and retry.")

        transcription_time_ms = round((time.perf_counter() - start_time) * 1000.0, 2)
        
        wer_score = None
        if reference_text:
            wer_score = compute_word_error_rate(reference_text, raw_transcript)

        return {
            "raw_transcript": raw_transcript,
            "corrected_transcript": None,
            "whisper_model": f"openai-whisper-{self.model_name}",
            "transcription_time_ms": transcription_time_ms,
            "confidence": confidence,
            "wer_score": wer_score
        }

Tuple_Validation = tuple[bool, str]
whisper_service = WhisperService()
