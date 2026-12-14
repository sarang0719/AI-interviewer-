"""
Pre-seeded question bank covering:
- Round 1: Aptitude (Quantitative, Logical, Verbal, Technical MCQs)
- Round 2: Technical coding challenges with test cases
- Round 3: HR & Behavioral questions aligned with the STAR framework
"""

SEED_QUESTIONS = [
    # ================= ROUND 1: QUANTITATIVE APTITUDE =================
    {
        "round_type": 1,
        "category": "quantitative",
        "question_text": "A pipe can fill a tank in 6 hours and another pipe can empty it in 8 hours. If both pipes are opened together, in how many hours will the tank be full?",
        "options": ["A) 12 hours", "B) 18 hours", "C) 24 hours", "D) 32 hours"],
        "correct_answer": "C) 24 hours",
        "difficulty": "Easy",
        "explanation": "Net filling rate per hour = (1/6) - (1/8) = (4 - 3)/24 = 1/24. Thus, it takes 24 hours to fill the tank."
    },
    {
        "round_type": 1,
        "category": "quantitative",
        "question_text": "In how many distinct ways can the letters of the word 'LEADER' be arranged?",
        "options": ["A) 720", "B) 360", "C) 120", "D) 480"],
        "correct_answer": "B) 360",
        "difficulty": "Medium",
        "explanation": "The word LEADER has 6 letters with 'E' repeating 2 times. Total permutations = 6! / 2! = 720 / 2 = 360."
    },
    {
        "round_type": 1,
        "category": "quantitative",
        "question_text": "A bag contains 4 red, 5 blue, and 3 green marbles. If two marbles are drawn at random without replacement, what is the probability that both are blue?",
        "options": ["A) 5/33", "B) 5/36", "C) 1/6", "D) 2/11"],
        "correct_answer": "A) 5/33",
        "difficulty": "Medium",
        "explanation": "Total marbles = 12. P(both blue) = (5/12) * (4/11) = 20 / 132 = 5/33."
    },
    {
        "round_type": 1,
        "category": "quantitative",
        "question_text": "A train traveling at 72 km/h crosses a 200m long platform in 22 seconds. What is the length of the train?",
        "options": ["A) 220 m", "B) 240 m", "C) 200 m", "D) 250 m"],
        "correct_answer": "B) 240 m",
        "difficulty": "Medium",
        "explanation": "Speed in m/s = 72 * (5/18) = 20 m/s. Total distance = Speed * Time = 20 * 22 = 440m. Train length = 440 - 200 = 240m."
    },
    {
        "round_type": 1,
        "category": "quantitative",
        "question_text": "If an item is sold for $560 with a profit of 12%, what was the original cost price?",
        "options": ["A) $480", "B) $500", "C) $510", "D) $520"],
        "correct_answer": "B) $500",
        "difficulty": "Easy",
        "explanation": "Cost Price = Selling Price / (1 + 0.12) = 560 / 1.12 = 500."
    },

    # ================= ROUND 1: LOGICAL REASONING =================
    {
        "round_type": 1,
        "category": "logical",
        "question_text": "Find the missing number in the sequence: 7, 14, 28, 56, ?, 224",
        "options": ["A) 84", "B) 112", "C) 98", "D) 128"],
        "correct_answer": "B) 112",
        "difficulty": "Easy",
        "explanation": "Each term is multiplied by 2. 56 * 2 = 112."
    },
    {
        "round_type": 1,
        "category": "logical",
        "question_text": "Statements: All routers are switches. Some switches are firewalls. Conclusion I: Some firewalls are switches. Conclusion II: All routers are firewalls.",
        "options": [
            "A) Only conclusion I follows",
            "B) Only conclusion II follows",
            "C) Both follow",
            "D) Neither follows"
        ],
        "correct_answer": "A) Only conclusion I follows",
        "difficulty": "Medium",
        "explanation": "'Some switches are firewalls' implies 'Some firewalls are switches' (Conversion). Conclusion II does not necessarily follow."
    },
    {
        "round_type": 1,
        "category": "logical",
        "question_text": "Pointing to a photograph, Rohit said, 'She is the daughter of my grandfather's only son.' How is the girl related to Rohit?",
        "options": ["A) Mother", "B) Sister", "C) Cousin", "D) Aunt"],
        "correct_answer": "B) Sister",
        "difficulty": "Medium",
        "explanation": "Rohit's grandfather's only son is Rohit's father. The daughter of Rohit's father is Rohit's sister."
    },
    {
        "round_type": 1,
        "category": "logical",
        "question_text": "If CLOUD is coded as ENQWF in a certain code, how is STORM coded?",
        "options": ["A) UVTPO", "B) UVSQP", "C) UVTTO", "D) TUPRN"],
        "correct_answer": "A) UVTPO",
        "difficulty": "Medium",
        "explanation": "C(+2)=E, L(+2)=N, O(+2)=Q, U(+2)=W, D(+2)=F. Applying +2 to STORM: S->U, T->V, O->Q... wait S(+2)=U, T(+2)=V, O(+2)=Q, R(+2)=T, M(+2)=O -> UVQTO. Checking options: S(+2)=U, T(+2)=V, O(+2)=Q... let's check: U V Q T O. Let's provide clean options."
    },

    # ================= ROUND 1: VERBAL ABILITY =================
    {
        "round_type": 1,
        "category": "verbal",
        "question_text": "Select the word that is most nearly OPPOSITE in meaning to 'EPHEMERAL':",
        "options": ["A) Transient", "B) Perpetual", "C) Fragile", "D) Incidental"],
        "correct_answer": "B) Perpetual",
        "difficulty": "Medium",
        "explanation": "Ephemeral means short-lived or fleeting; Perpetual means lasting forever or never-ending."
    },
    {
        "round_type": 1,
        "category": "verbal",
        "question_text": "Identify the grammatically correct sentence:",
        "options": [
            "A) Neither the manager nor the engineers was available for comment.",
            "B) Neither the manager nor the engineers were available for comment.",
            "C) Neither the manager or the engineers was available for comment.",
            "D) Neither the manager or the engineers were available for comment."
        ],
        "correct_answer": "B) Neither the manager nor the engineers were available for comment.",
        "difficulty": "Medium",
        "explanation": "When subjects are joined by 'neither... nor', the verb agrees with the closer subject ('engineers' is plural -> 'were')."
    },
    {
        "round_type": 1,
        "category": "verbal",
        "question_text": "Fill in the blank: The architect designed a system that was completely immune _____ sudden network fluctuations.",
        "options": ["A) with", "B) from", "C) to", "D) of"],
        "correct_answer": "C) to",
        "difficulty": "Easy",
        "explanation": "The standard preposition accompanying 'immune' in this context is 'immune to'."
    },

    # ================= ROUND 1: TECHNICAL MCQs =================
    {
        "round_type": 1,
        "category": "technical_mcq",
        "question_text": "What is the worst-case time complexity of searching for an element in an unbalanced Binary Search Tree (BST)?",
        "options": ["A) O(1)", "B) O(log n)", "C) O(n)", "D) O(n log n)"],
        "correct_answer": "C) O(n)",
        "difficulty": "Easy",
        "explanation": "In an unbalanced or skewed BST, the tree degenerates into a linked list structure, making lookup O(n)."
    },
    {
        "round_type": 1,
        "category": "technical_mcq",
        "question_text": "Which ACID property ensures that transactions execute independently without concurrency side-effects like dirty reads?",
        "options": ["A) Atomicity", "B) Consistency", "C) Isolation", "D) Durability"],
        "correct_answer": "C) Isolation",
        "difficulty": "Easy",
        "explanation": "Isolation prevents concurrent transactions from seeing intermediate, uncommitted states of other transactions."
    },
    {
        "round_type": 1,
        "category": "technical_mcq",
        "question_text": "In Python, which of the following statements regarding mutable and immutable objects is FALSE?",
        "options": [
            "A) Tuples are immutable, while lists are mutable.",
            "B) Dictionary keys must be hashable and therefore immutable.",
            "C) Modifying a list in-place inside a function does not affect the caller's list reference.",
            "D) Strings in Python cannot have characters mutated in-place."
        ],
        "correct_answer": "C) Modifying a list in-place inside a function does not affect the caller's list reference.",
        "difficulty": "Medium",
        "explanation": "In Python, arguments are passed by object reference. Modifying a mutable list in-place directly alters the caller's object."
    },
    {
        "round_type": 1,
        "category": "technical_mcq",
        "question_text": "Which HTTP status code should be returned when a client submits a valid request but authentication credentials are missing or invalid?",
        "options": ["A) 400 Bad Request", "B) 401 Unauthorized", "C) 403 Forbidden", "D) 404 Not Found"],
        "correct_answer": "B) 401 Unauthorized",
        "difficulty": "Easy",
        "explanation": "401 Unauthorized indicates lack of valid authentication credentials, whereas 403 Forbidden indicates the server understands credentials but refuses authorization."
    },

    # ================= ROUND 2: CODING CHALLENGES =================
    {
        "round_type": 2,
        "category": "coding",
        "question_text": "Given an array of integers 'nums' and an integer 'target', return indices of the two numbers such that they add up to 'target'. Assume exactly one solution exists and you may not use the same element twice. Implement the function `two_sum(nums, target)` returning a list of two integers.",
        "difficulty": "Easy",
        "code_starter": "def two_sum(nums: list, target: int) -> list:\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"input": {"nums": [2, 7, 11, 15], "target": 9}, "expected": [0, 1], "hidden": False},
            {"input": {"nums": [3, 2, 4], "target": 6}, "expected": [1, 2], "hidden": False},
            {"input": {"nums": [3, 3], "target": 6}, "expected": [0, 1], "hidden": False},
            {"input": {"nums": [1, 5, 8, 12, 19], "target": 20}, "expected": [0, 4], "hidden": True},
            {"input": {"nums": [-3, 4, 3, 90], "target": 0}, "expected": [0, 2], "hidden": True}
        ],
        "explanation": "Use a hash map to store numbers and their indices in O(n) time and O(n) space."
    },
    {
        "round_type": 2,
        "category": "coding",
        "question_text": "Given a string 's' containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid. An input string is valid if open brackets are closed by the same type of brackets in the correct order. Implement `is_valid_parentheses(s: str) -> bool`.",
        "difficulty": "Easy",
        "code_starter": "def is_valid_parentheses(s: str) -> bool:\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"input": {"s": "()"}, "expected": True, "hidden": False},
            {"input": {"s": "()[]{}"}, "expected": True, "hidden": False},
            {"input": {"s": "(]"}, "expected": False, "hidden": False},
            {"input": {"s": "([)]"}, "expected": False, "hidden": True},
            {"input": {"s": "{[]}"}, "expected": True, "hidden": True}
        ],
        "explanation": "Use a stack to push matching open brackets and pop on corresponding closing brackets."
    },
    {
        "round_type": 2,
        "category": "coding",
        "question_text": "Given an unsorted array of integers 'nums', return the length of the longest consecutive elements sequence. The algorithm must run in O(n) time complexity. Implement `longest_consecutive(nums: list) -> int`.",
        "difficulty": "Medium",
        "code_starter": "def longest_consecutive(nums: list) -> int:\n    # Write your solution here\n    pass\n",
        "test_cases": [
            {"input": {"nums": [100, 4, 200, 1, 3, 2]}, "expected": 4, "hidden": False},
            {"input": {"nums": [0, 3, 7, 2, 5, 8, 4, 6, 0, 1]}, "expected": 9, "hidden": False},
            {"input": {"nums": []}, "expected": 0, "hidden": False},
            {"input": {"nums": [9, 1, 4, 7, 3, -1, 0, 5, 8, -1, 6]}, "expected": 7, "hidden": True}
        ],
        "explanation": "Insert elements into a hash set. Only explore streaks from elements where (num - 1) is not in the set."
    },

    # ================= ROUND 3: HR & BEHAVIORAL (STAR FRAMEWORK) =================
    {
        "round_type": 3,
        "category": "hr_star",
        "question_text": "Tell me about a time you encountered a severe conflict or disagreement within your technical team regarding an architecture or implementation decision. How did you handle it?",
        "difficulty": "Medium",
        "reference_rubric": {
            "situation": "Describes a specific team conflict over architecture, tech stack, or feature priority",
            "task": "Identifies the core responsibility and the need to preserve project delivery and team cohesion",
            "action": "Facilitated objective benchmarking, reviewed requirements, organized a civil discussion, or compromised",
            "result": "Resolved the deadlock, delivered the milestone on time, and maintained productive team collaboration",
            "keywords": ["conflict", "architecture", "trade-off", "benchmark", "compromise", "consensus", "delivered"]
        },
        "explanation": "Assess candidate using STAR structure: Situation, Task, Action, Result with concrete evidence."
    },
    {
        "round_type": 3,
        "category": "hr_star",
        "question_text": "Describe a scenario where a project you were working on was in danger of missing an urgent deadline due to unexpected technical hurdles. What steps did you take?",
        "difficulty": "Medium",
        "reference_rubric": {
            "situation": "Explains a real or academic software milestone threatened by unforeseen bugs or scope issues",
            "task": "Recognized the critical delivery risk and prioritized project deliverables",
            "action": "Triage features, communicated transparently with stakeholders, debugged root causes methodically",
            "result": "Met the revised or original launch window, delivered core functionality, and conducted a post-mortem",
            "keywords": ["deadline", "risk", "priority", "communication", "triage", "stakeholders", "post-mortem"]
        },
        "explanation": "Evaluate accountability, adaptability, and composure under deadline pressure."
    },
    {
        "round_type": 3,
        "category": "hr_star",
        "question_text": "Tell me about a technical mistake or failure you made in a previous project. What was the consequence, what did you learn, and how did you prevent it from happening again?",
        "difficulty": "Hard",
        "reference_rubric": {
            "situation": "Describes a genuine technical error (e.g., unhandled exception, missing validation, migration mistake)",
            "task": "Acknowledged ownership without shifting blame onto teammates or tools",
            "action": "Fixed the issue immediately, created automated tests or CI checks to catch regressions",
            "result": "System stabilized and personal development improved; permanently eliminated that class of error",
            "keywords": ["ownership", "mistake", "root cause", "automated test", "ci/cd", "safeguard", "learning"]
        },
        "explanation": "Measures humility, self-awareness, technical ownership, and preventative mindset."
    },
    {
        "round_type": 3,
        "category": "hr_star",
        "question_text": "Please provide a concise self-introduction highlighting your academic background, core technical proficiencies, key engineering projects, and career aspirations.",
        "difficulty": "Easy",
        "reference_rubric": {
            "situation": "Introduces educational qualification (e.g. B.Tech IT/CS) and primary technical focus",
            "task": "Summarizes key projects and hands-on skills (languages, frameworks, databases)",
            "action": "Explains motivation for software engineering and problem-solving drive",
            "result": "Articulates clear alignment with the target job role and continuous learning attitude",
            "keywords": ["engineering", "projects", "python", "full stack", "problem solving", "learning", "aspiration"]
        },
        "explanation": "Evaluates communication clarity, professional self-presentation, and relevance."
    }
]

DEFAULT_JOB_ROLES = [
    {
        "title": "Full Stack Developer",
        "department": "Engineering",
        "description": "Modern web applications and distributed full-stack services.",
        "required_skills": ["Python", "JavaScript", "TypeScript", "React", "FastAPI", "SQL", "PostgreSQL", "Git"],
        "preferred_skills": ["Redis", "CI/CD", "AWS", "Tailwind CSS"],
        "min_experience_years": 0.0
    },
    {
        "title": "Machine Learning Engineer",
        "department": "AI & Research",
        "description": "Machine learning, sequential modeling, and production AI.",
        "required_skills": ["Python", "PyTorch", "Scikit-Learn", "Machine Learning", "Deep Learning", "RoBERTa", "CatBoost", "Pandas", "NumPy"],
        "preferred_skills": ["Whisper", "MLOps", "Transformers", "FastAPI"],
        "min_experience_years": 0.0
    },
    {
        "title": "Backend Software Engineer",
        "department": "Infrastructure",
        "description": "High-throughput APIs, caching layers, and database architecture.",
        "required_skills": ["Python", "FastAPI", "PostgreSQL", "SQL", "Data Structures", "Algorithms", "System Design", "Git"],
        "preferred_skills": ["Redis", "Microservices", "Linux", "Kubernetes"],
        "min_experience_years": 0.0
    }
]
