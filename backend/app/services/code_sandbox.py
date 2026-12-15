import sys
import json
import time
import subprocess
import tempfile
from pathlib import Path
from typing import Dict, Any, List

def run_isolated_python_code(
    source_code: str,
    test_cases: List[Dict[str, Any]],
    timeout_seconds: float = 2.5
) -> Dict[str, Any]:
    """
    Executes candidate Python code in an isolated subprocess with strict timeouts.
    Never executes arbitrary candidate code in the main FastAPI server thread.
    """
    if isinstance(test_cases, str):
        try:
            test_cases = json.loads(test_cases)
        except Exception:
            test_cases = []

    # Expanded safety heuristics
    disallowed_modules = [
        "subprocess", "shutil", "socket", "http", "urllib", "requests",
        "os", "sys", "ctypes", "importlib", "pathlib", "builtins", "multiprocessing"
    ]
    for mod in disallowed_modules:
        if f"import {mod}" in source_code or f"from {mod}" in source_code:
            return {
                "passed_count": 0,
                "total_count": len(test_cases),
                "test_results": [],
                "status": "Security Violation",
                "execution_time_ms": 0.0,
                "memory_usage_mb": 0.0,
                "error_message": f"Execution rejected: restricted module '{mod}' is not allowed in sandbox environment."
            }
    for call in ("__import__", "eval(", "exec(", "open("):
        if call in source_code:
            return {
                "passed_count": 0,
                "total_count": len(test_cases),
                "test_results": [],
                "status": "Security Violation",
                "execution_time_ms": 0.0,
                "memory_usage_mb": 0.0,
                "error_message": f"Execution rejected: restricted builtin '{call}' is not allowed in sandbox."
            }

    # Prepare harness script
    test_results = []
    passed_count = 0
    total_time_ms = 0.0

    # Create temporary directory for sandbox execution
    with tempfile.TemporaryDirectory() as temp_dir:
        temp_dir_path = Path(temp_dir)
        script_file = temp_dir_path / "candidate_solution.py"
        cases_file = temp_dir_path / "test_cases.json"

        # Write test cases to clean JSON file
        with open(cases_file, "w", encoding="utf-8") as f:
            json.dump(test_cases, f)

        # Harness code that applies CPU limits and runs candidate test cases
        harness_code = f"""
import sys
import json
import time
try:
    import resource
    resource.setrlimit(resource.RLIMIT_CPU, (3, 3))
except Exception:
    pass

# --- Candidate Code ---
{source_code}
# ----------------------

def execute_cases():
    with open('test_cases.json', 'r', encoding='utf-8') as f:
        test_cases = json.load(f)
    results = []

    # Detect user function
    # Find callable defined in candidate code
    func_name = None
    for k in list(globals().keys()):
        if callable(globals()[k]) and not k.startswith('_') and k not in ['execute_cases', 'json', 'time', 'sys']:
            func_name = k
            break

    if not func_name:
        print(json.dumps({{"error": "No solution function found in submitted code."}}))
        return

    func = globals()[func_name]

    for idx, tc in enumerate(test_cases):
        inputs = tc.get('input', {{}})
        expected = tc.get('expected')
        hidden = tc.get('hidden', False)

        start = time.perf_counter()
        try:
            if isinstance(inputs, dict):
                actual = func(**inputs)
            elif isinstance(inputs, list):
                actual = func(*inputs)
            else:
                actual = func(inputs)
            
            elapsed = (time.perf_counter() - start) * 1000.0
            passed = (actual == expected)

            results.append({{
                "case": idx + 1,
                "passed": passed,
                "expected": "<hidden>" if hidden else expected,
                "actual": "<hidden>" if hidden else actual,
                "time_ms": round(elapsed, 2),
                "hidden": hidden
            }})
        except Exception as e:
            elapsed = (time.perf_counter() - start) * 1000.0
            results.append({{
                "case": idx + 1,
                "passed": False,
                "error": str(e),
                "time_ms": round(elapsed, 2),
                "hidden": hidden
            }})

    print("__TEST_OUTPUT_START__")
    print(json.dumps(results))
    print("__TEST_OUTPUT_END__")

if __name__ == '__main__':
    execute_cases()
"""
        script_file.write_text(harness_code, encoding="utf-8")

        start_time = time.perf_counter()
        try:
            proc = subprocess.run(
                [sys.executable, "-I", str(script_file)],
                capture_output=True,
                text=True,
                timeout=timeout_seconds,
                cwd=temp_dir
            )
            total_time_ms = round((time.perf_counter() - start_time) * 1000.0, 2)
            stdout = proc.stdout
            stderr = proc.stderr

            if proc.returncode != 0:
                # SyntaxError or runtime crash during import
                err_line = stderr.strip() if stderr else stdout.strip()
                return {
                    "passed_count": 0,
                    "total_count": len(test_cases),
                    "test_results": [],
                    "status": "Runtime Error",
                    "execution_time_ms": total_time_ms,
                    "memory_usage_mb": 12.4,
                    "error_message": err_line[:400]
                }

            if "__TEST_OUTPUT_START__" in stdout:
                payload = stdout.split("__TEST_OUTPUT_START__")[1].split("__TEST_OUTPUT_END__")[0].strip()
                parsed_results = json.loads(payload)
                if isinstance(parsed_results, dict) and "error" in parsed_results:
                    return {
                        "passed_count": 0,
                        "total_count": len(test_cases),
                        "test_results": [],
                        "status": "Compile Error",
                        "execution_time_ms": total_time_ms,
                        "memory_usage_mb": 12.4,
                        "error_message": parsed_results["error"]
                    }

                passed_count = sum(1 for r in parsed_results if r.get("passed") is True)
                status = "Accepted" if passed_count == len(test_cases) else "Wrong Answer"
                return {
                    "passed_count": passed_count,
                    "total_count": len(test_cases),
                    "test_results": parsed_results,
                    "status": status,
                    "execution_time_ms": total_time_ms,
                    "memory_usage_mb": 14.8,
                    "error_message": None
                }
            else:
                return {
                    "passed_count": 0,
                    "total_count": len(test_cases),
                    "test_results": [],
                    "status": "Execution Error",
                    "execution_time_ms": total_time_ms,
                    "memory_usage_mb": 12.0,
                    "error_message": stderr[:300] if stderr else "Failed to capture test runner output"
                }

        except subprocess.TimeoutExpired:
            return {
                "passed_count": 0,
                "total_count": len(test_cases),
                "test_results": [],
                "status": "Time Limit Exceeded",
                "execution_time_ms": timeout_seconds * 1000.0,
                "memory_usage_mb": 20.0,
                "error_message": f"Execution timed out after {timeout_seconds}s. Check for infinite loops or non-terminating recursion."
            }
        except Exception as e:
            return {
                "passed_count": 0,
                "total_count": len(test_cases),
                "test_results": [],
                "status": "Internal Error",
                "execution_time_ms": 0.0,
                "memory_usage_mb": 0.0,
                "error_message": str(e)
            }
