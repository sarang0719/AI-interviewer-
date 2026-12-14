from typing import List, Dict, Any, Optional

class FeedbackEngine:
    """
    Evidence-backed Personalized Practice Recommendation Engine.
    Maps observed weaknesses directly to concrete practice tasks,
    evidence quotes from test failures/transcripts, and next-session success criteria.
    """
    def generate_recommendations(
        self,
        attempt_id: int,
        user_id: int,
        round_1_answers: List[Dict[str, Any]],
        round_2_results: List[Dict[str, Any]],
        round_3_answers: List[Dict[str, Any]],
        resume_analysis: Optional[Dict[str, Any]] = None
    ) -> List[Dict[str, Any]]:
        recommendations = []

        # 1. Inspect Resume Gaps
        if resume_analysis and resume_analysis.get("missing_skills"):
            missing = resume_analysis["missing_skills"][:3]
            for skill in missing:
                recommendations.append({
                    "attempt_id": attempt_id,
                    "user_id": user_id,
                    "topic": f"Skill Alignment: {skill}",
                    "weakness_evidence": f"Candidate resume lacks '{skill}' which is required by the target job profile.",
                    "recommended_action": f"Complete hands-on foundational tutorials and integrate '{skill}' into a portfolio project.",
                    "practice_task": f"Build a practical demonstration project utilizing {skill} and document architectural patterns in a README.",
                    "resource_link": f"https://devdocs.io/{skill.lower().replace(' ', '-')}" if " " not in skill else "https://roadmap.sh",
                    "priority": "High",
                    "status": "pending"
                })

        # 2. Inspect Round 1 (Aptitude & Technical MCQs)
        category_errors = {}
        for ans in round_1_answers:
            if ans.get("is_correct") is False:
                cat = ans.get("category", "General Aptitude")
                category_errors[cat] = category_errors.get(cat, 0) + 1

        for cat, err_count in category_errors.items():
            if err_count >= 1:
                topic_title = cat.replace("_", " ").title()
                recommendations.append({
                    "attempt_id": attempt_id,
                    "user_id": user_id,
                    "topic": f"{topic_title} Fundamentals",
                    "weakness_evidence": f"Candidate missed {err_count} question(s) in the {topic_title} assessment category.",
                    "recommended_action": f"Review core mathematical and conceptual shortcuts for {topic_title} under timed conditions.",
                    "practice_task": f"Solve 10 timed practice drills specifically covering {topic_title} concepts.",
                    "resource_link": "https://www.geeksforgeeks.org/aptitude-questions-and-answers/",
                    "priority": "Medium",
                    "status": "pending"
                })

        # 3. Inspect Round 2 (Coding & Technical)
        for code_item in round_2_results:
            passed = code_item.get("passed_count", 0)
            total = code_item.get("total_count", 1)
            status = code_item.get("status", "Accepted")
            if status != "Accepted" or passed < total:
                err_msg = code_item.get("error_message") or f"Passed {passed}/{total} test cases"
                recommendations.append({
                    "attempt_id": attempt_id,
                    "user_id": user_id,
                    "topic": "Algorithmic Edge-Case Handling & Debugging",
                    "weakness_evidence": f"Coding challenge did not satisfy all test assertions: {err_msg}.",
                    "recommended_action": "Test code locally with empty inputs, negative numbers, and boundary limits before submitting.",
                    "practice_task": "Re-implement the challenge ensuring explicit checks for empty inputs and single-element edge conditions.",
                    "resource_link": "https://leetcode.com/explore/",
                    "priority": "High",
                    "status": "pending"
                })

        # 4. Inspect Round 3 (HR & Behavioral STAR)
        for hr_ans in round_3_answers:
            rubric = hr_ans.get("rubric_scores", {})
            evidence_score = rubric.get("evidence", 100.0)
            relevance_score = rubric.get("relevance", 100.0)
            if evidence_score < 65.0:
                recommendations.append({
                    "attempt_id": attempt_id,
                    "user_id": user_id,
                    "topic": "STAR Behavioral Structuring (Evidence & Metrics)",
                    "weakness_evidence": "Response provided general claims without quantifying the concrete business or engineering impact of the Result.",
                    "recommended_action": "Adopt the STAR model (Situation, Task, Action, Result). State the exact metrics improved (e.g., latency decreased by 30%).",
                    "practice_task": "Record a 90-second mock response focusing on a technical project hurdle and highlight measurable outcomes.",
                    "resource_link": "https://www.themuse.com/advice/star-interview-method",
                    "priority": "Medium",
                    "status": "pending"
                })
            elif relevance_score < 65.0:
                recommendations.append({
                    "attempt_id": attempt_id,
                    "user_id": user_id,
                    "topic": "Question Context & Technical Depth",
                    "weakness_evidence": "Response diverged from the specific technical trade-off requested in the question prompt.",
                    "recommended_action": "Directly address the architectural challenge first before elaborating on tangential team details.",
                    "practice_task": "Practice structured outline framing: 1 sentence for Situation, 1 for Task, 3 for Action, 1 for Result.",
                    "resource_link": "https://hbr.org/2021/11/how-to-answer-the-hardest-interview-questions",
                    "priority": "Medium",
                    "status": "pending"
                })

        return recommendations[:6]

feedback_engine = FeedbackEngine()
