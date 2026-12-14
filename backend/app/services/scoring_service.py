from typing import Dict, Any, List, Optional
from app.config import settings

class ScoringService:
    """
    Computes overall weighted interview assessment score.
    Dynamically renormalizes weights if specific rounds are pending or skipped,
    clearly reporting component completion states.
    Keeps rule-based score strictly separate from AI model predictions.
    """
    def __init__(self):
        self.default_weights = {
            "resume": settings.WEIGHT_RESUME,
            "round_1": settings.WEIGHT_ROUND_1_APTITUDE,
            "round_2": settings.WEIGHT_ROUND_2_TECHNICAL,
            "round_3": settings.WEIGHT_ROUND_3_HR
        }

    def compute_attempt_score(
        self,
        resume_score: Optional[float],
        round_1_score: Optional[float],
        round_2_score: Optional[float],
        round_3_score: Optional[float],
        custom_weights: Optional[Dict[str, float]] = None
    ) -> Dict[str, Any]:
        weights = custom_weights or self.default_weights.copy()
        
        components = {
            "resume": resume_score,
            "round_1": round_1_score,
            "round_2": round_2_score,
            "round_3": round_3_score
        }

        # Filter completed components
        completed_components = {k: v for k, v in components.items() if v is not None}
        missing_components = [k for k, v in components.items() if v is None]

        if not completed_components:
            return {
                "overall_score": 0.0,
                "is_fully_completed": False,
                "completed_rounds_count": 0,
                "component_scores": components,
                "applied_weights": weights,
                "missing_components": missing_components,
                "explanation": "No rounds or resume analyses have been completed yet."
            }

        # Sum eligible weights for renormalization
        eligible_weight_sum = sum(weights[k] for k in completed_components.keys())

        if eligible_weight_sum == 0:
            renormalized_weights = {k: 1.0 / len(completed_components) for k in completed_components.keys()}
        else:
            renormalized_weights = {
                k: round(weights[k] / eligible_weight_sum, 4) 
                for k in completed_components.keys()
            }

        # Weighted calculation
        overall_score = sum(
            completed_components[k] * renormalized_weights[k] 
            for k in completed_components.keys()
        )
        overall_score = round(min(100.0, max(0.0, overall_score)), 1)

        is_fully_completed = (len(missing_components) == 0)

        # Radar chart payload for visualizer
        radar_data = [
            {"subject": "Resume Match", "score": resume_score if resume_score is not None else 0.0, "fullMark": 100},
            {"subject": "Aptitude & Logic", "score": round_1_score if round_1_score is not None else 0.0, "fullMark": 100},
            {"subject": "Technical & Coding", "score": round_2_score if round_2_score is not None else 0.0, "fullMark": 100},
            {"subject": "HR & STAR Delivery", "score": round_3_score if round_3_score is not None else 0.0, "fullMark": 100}
        ]

        return {
            "overall_score": overall_score,
            "is_fully_completed": is_fully_completed,
            "completed_rounds_count": len(completed_components),
            "component_scores": components,
            "applied_weights": renormalized_weights,
            "missing_components": missing_components,
            "radar_data": radar_data,
            "explanation": (
                "All components completed." if is_fully_completed 
                else f"Dynamically renormalized weights across {len(completed_components)} completed component(s). Missing: {', '.join(missing_components)}"
            )
        }

scoring_service = ScoringService()
