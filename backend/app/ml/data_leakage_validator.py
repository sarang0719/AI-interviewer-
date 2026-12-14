from typing import Tuple, Dict, Any, Set
import numpy as np
import pandas as pd
from sklearn.model_selection import GroupShuffleSplit
from sklearn.preprocessing import StandardScaler

class DataLeakageValidator:
    """
    Enforces strict candidate-level splitting and detects potential data leakage.
    Guarantees that train, validation, and test partitions contain disjoint candidate sets.
    """
    @staticmethod
    def split_by_candidate_group(
        df: pd.DataFrame,
        train_ratio: float = 0.70,
        val_ratio: float = 0.15,
        test_ratio: float = 0.15,
        random_state: int = 42
    ) -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
        """
        Splits data grouped strictly by candidate_id.
        All answers and sessions belonging to Candidate X exist exclusively in either train, val, or test.
        """
        assert abs((train_ratio + val_ratio + test_ratio) - 1.0) < 1e-5, "Split ratios must sum to 1.0"
        
        candidates = df["candidate_id"].unique()
        rng = np.random.RandomState(random_state)
        shuffled_candidates = rng.permutation(candidates)

        n_total = len(shuffled_candidates)
        n_train = int(n_total * train_ratio)
        n_val = int(n_total * val_ratio)

        train_cands = set(shuffled_candidates[:n_train])
        val_cands = set(shuffled_candidates[n_train:n_train + n_val])
        test_cands = set(shuffled_candidates[n_train + n_val:])

        train_df = df[df["candidate_id"].isin(train_cands)].copy()
        val_df = df[df["candidate_id"].isin(val_cands)].copy()
        test_df = df[df["candidate_id"].isin(test_cands)].copy()

        # Run verification assertion
        is_leak_free, error_msg = DataLeakageValidator.verify_zero_candidate_leakage(train_df, val_df, test_df)
        if not is_leak_free:
            raise ValueError(f"Data leakage detected during candidate group split: {error_msg}")

        return train_df, val_df, test_df

    @staticmethod
    def verify_zero_candidate_leakage(
        train_df: pd.DataFrame,
        val_df: pd.DataFrame,
        test_df: pd.DataFrame
    ) -> Tuple[bool, str]:
        """
        Validates mathematical disjointness across candidate groups.
        """
        train_cands: Set[str] = set(train_df["candidate_id"])
        val_cands: Set[str] = set(val_df["candidate_id"])
        test_cands: Set[str] = set(test_df["candidate_id"])

        train_val_overlap = train_cands.intersection(val_cands)
        if train_val_overlap:
            return False, f"Overlap between Train and Val sets: {len(train_val_overlap)} candidate(s) found in both."

        train_test_overlap = train_cands.intersection(test_cands)
        if train_test_overlap:
            return False, f"Overlap between Train and Test sets: {len(train_test_overlap)} candidate(s) found in both."

        val_test_overlap = val_cands.intersection(test_cands)
        if val_test_overlap:
            return False, f"Overlap between Val and Test sets: {len(val_test_overlap)} candidate(s) found in both."

        return True, "No candidate data leakage detected. Partitions are strictly disjoint."

    @staticmethod
    def fit_scaler_on_train_only(
        train_features: np.ndarray,
        val_features: np.ndarray,
        test_features: np.ndarray
    ) -> Tuple[np.ndarray, np.ndarray, np.ndarray, StandardScaler]:
        """
        Scalers and feature normalizers MUST only fit on the training split to prevent statistical leakage.
        """
        scaler = StandardScaler()
        train_scaled = scaler.fit_transform(train_features)
        val_scaled = scaler.transform(val_features)
        test_scaled = scaler.transform(test_features)
        return train_scaled, val_scaled, test_scaled, scaler
