import numpy as np
import pytest
from app.services.communication_service import delivery, distance, pronunciation, decode


def test_delivery_counts_repetition_filler_and_pause():
    samples = np.ones(16000*5,dtype=np.int16)*200
    words = [{"word":w,"start":start,"end":start+.24}
             for w,start in zip(["um","I","I","fixed","it"],[0,.3,.6,2.8,3.1])]
    fluency, pace = delivery(samples,words)
    assert "1 transcribed fillers, 1 immediate repeats and 1 gaps" in fluency["feedback"]
    assert 0 <= fluency["score"] < 10
    assert 0 <= pace["score"] <= 10


def test_pronunciation_tolerates_related_phones_and_gates_language():
    assert distance(["AH"],["AH"]) == 0
    assert 0 < distance(["AH"],["AA"]) < distance(["AH"],["K"])
    result, hints = pronunciation(np.zeros(16000,dtype=np.int16), [], "ta")
    assert result["score"] is None and not hints


def test_invalid_audio(tmp_path):
    invalid = tmp_path/"sample.webm"
    invalid.write_bytes(b"not recorded audio")
    with pytest.raises(ValueError, match="decoded"):
        decode(invalid)
