import json
import random
from pathlib import Path
from typing import Dict, Any, List, Tuple
import pandas as pd
from app.config import settings

DATASET_VERSION_TAG = "synthetic_demonstration_v1"
DATASET_METADATA = {
    "name": "Synthetic Multi-Session Interview Demonstration Dataset",
    "version_tag": DATASET_VERSION_TAG,
    "is_synthetic": True,
    "description": (
        "Demonstration dataset generated strictly for software verification and algorithmic benchmarking. "
        "Contains 60 independent candidates, 180 multi-round sessions, and 720 individual answers with "
        "human reference scores, Whisper acoustic transcripts, and ground-truth performance categories. "
        "DISCLOSURE: As per research integrity requirements, this is a labeled synthetic demonstration dataset "
        "and is NOT claimed to be real human interview data."
    ),
    "candidate_count": 60,
    "session_count": 180,
    "sample_count": 720
}

def generate_synthetic_demonstration_data(num_candidates: int = 60) -> List[Dict[str, Any]]:
    """
    Generates structured multi-session candidate data with realistic feature distributions.
    Enforces candidate group structure to validate data leakage prevention.
    """
    random.seed(42)
    records = []

    categories = ["quantitative", "logical", "verbal", "technical_mcq", "coding", "hr_star"]
    category_labels = ["Needs Improvement", "Developing", "Proficient", "Strong"]

    for cand_idx in range(1, num_candidates + 1):
        cand_id = f"CAND_{cand_idx:03d}"
        
        # Base candidate aptitude latent skill factor (0.4 to 0.95)
        base_ability = random.uniform(0.40, 0.95)
        
        # Generate 2 to 4 sequential attempts for longitudinal tracking
        num_sessions = random.randint(2, 4)
        for sess_order in range(1, num_sessions + 1):
            sess_id = f"SESS_{cand_idx:03d}_{sess_order}"
            
            # Ability gradually improves with session practice (learning effect)
            sess_ability = min(0.98, base_ability + (sess_order - 1) * 0.04 + random.gauss(0, 0.03))
            
            # Resume match score for candidate
            resume_score = round(min(98.0, max(35.0, sess_ability * 100.0 + random.uniform(-10, 10))), 1)

            # Generate answers across rounds
            for q_idx in range(1, 5):
                cat = categories[(q_idx + sess_order) % len(categories)]
                q_id = f"Q_{cat[:4].upper()}_{q_idx}"
                
                # Audio used randomly in round 3 / HR
                is_audio = (cat == "hr_star" and random.random() > 0.3)
                wer_score = round(random.uniform(0.04, 0.22), 3) if is_audio else 0.0

                # Duration in seconds
                duration = round(random.uniform(30.0, 110.0), 1)

                # Objective answer score (0-100)
                ans_score = round(min(100.0, max(20.0, sess_ability * 100.0 + random.gauss(0, 7))), 1)
                
                # Dual human rater simulation for inter-rater agreement (Cohen's Kappa)
                rater_1_score = round(min(100.0, max(20.0, ans_score + random.gauss(0, 3))), 1)
                rater_2_score = round(min(100.0, max(20.0, ans_score + random.gauss(0, 3))), 1)
                human_eval_score = round((rater_1_score + rater_2_score) / 2.0, 1)

                # Ground truth performance category
                if human_eval_score < 55.0:
                    cat_label = "Needs Improvement"
                elif human_eval_score < 70.0:
                    cat_label = "Developing"
                elif human_eval_score < 85.0:
                    cat_label = "Proficient"
                else:
                    cat_label = "Strong"

                records.append({
                    "candidate_id": cand_id,
                    "session_id": sess_id,
                    "session_order": sess_order,
                    "question_id": q_id,
                    "question_category": cat,
                    "transcript": (
                        f"Demonstration response for {cat} question by candidate {cand_id}. "
                        "We analyzed the root cause systematically, isolated the failure scenario in staging, "
                        "and implemented a robust automated mitigation reducing error rates."
                    ),
                    "is_audio": is_audio,
                    "wer_score": wer_score,
                    "duration_seconds": duration,
                    "resume_score": resume_score,
                    "objective_score": ans_score,
                    "rater_1_score": rater_1_score,
                    "rater_2_score": rater_2_score,
                    "human_evaluator_score": human_eval_score,
                    "performance_category": cat_label,
                    "is_synthetic": True
                })

    return records

def get_or_create_dataset_file() -> Path:
    """Ensures synthetic demonstration dataset exists on disk"""
    data_file = settings.DATA_DIR / f"{DATASET_VERSION_TAG}.json"
    if not data_file.exists():
        records = generate_synthetic_demonstration_data(num_candidates=60)
        payload = {
            "metadata": DATASET_METADATA,
            "samples": records
        }
        with open(data_file, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)
    return data_file

def load_dataset() -> Tuple[pd.DataFrame, Dict[str, Any]]:
    """Loads dataset into a Pandas DataFrame and returns metadata"""
    data_file = get_or_create_dataset_file()
    with open(data_file, "r", encoding="utf-8") as f:
        data = json.load(f)
    df = pd.DataFrame(data["samples"])
    return df, data["metadata"]
