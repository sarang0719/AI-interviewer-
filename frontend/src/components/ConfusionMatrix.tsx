import React from 'react';

interface ConfusionMatrixProps {
  labels: string[];
  matrix: number[][];
}

export const ConfusionMatrix: React.FC<ConfusionMatrixProps> = ({ labels, matrix }) => {
  if (!matrix || matrix.length === 0) {
    return <div className="text-zinc-500 text-xs italic">No confusion matrix data available.</div>;
  }

  // Find max value in matrix for relative color scaling
  const maxValue = Math.max(...matrix.flatMap((row) => row), 1);

  const getCellColor = (value: number, isDiagonal: boolean) => {
    const intensity = Math.min(1.0, value / maxValue);
    if (isDiagonal) {
      if (intensity > 0.6) return 'bg-emerald-500/80 text-white font-bold shadow-[0_0_12px_rgba(16,185,129,0.3)]';
      if (intensity > 0.3) return 'bg-emerald-500/40 text-emerald-100 font-semibold';
      return 'bg-emerald-500/20 text-emerald-300';
    } else {
      if (value === 0) return 'bg-[#0a0c12]/60 text-zinc-600';
      if (intensity > 0.5) return 'bg-rose-500/40 text-rose-200 font-semibold';
      return 'bg-rose-500/20 text-rose-300';
    }
  };

  return (
    <div className="overflow-x-auto">
      <div className="inline-block min-w-full">
        <div className="text-center text-xs font-bold text-zinc-300 mb-2 uppercase tracking-wider font-mono">
          Predicted Performance Category →
        </div>

        <div className="flex">
          {/* Y-axis label */}
          <div className="writing-mode-vertical rotate-180 text-center text-xs font-bold text-zinc-400 mr-2 flex items-center justify-center uppercase tracking-wider font-mono">
            True Human Reference ↓
          </div>

          <div className="flex-1">
            <table className="border-collapse table-fixed w-full text-center">
              <thead>
                <tr>
                  <th className="p-2 text-xs font-medium text-zinc-500"></th>
                  {labels.map((lbl, idx) => (
                    <th key={idx} className="p-2 text-[11px] font-mono font-semibold text-zinc-300 truncate max-w-[90px]" title={lbl}>
                      {lbl.split(' ')[0]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrix.map((row, rIdx) => (
                  <tr key={rIdx}>
                    <td className="p-2 text-[11px] font-mono font-semibold text-zinc-300 text-right truncate max-w-[100px]" title={labels[rIdx]}>
                      {labels[rIdx].split(' ')[0]}
                    </td>
                    {row.map((val, cIdx) => {
                      const isDiag = rIdx === cIdx;
                      return (
                        <td key={cIdx} className="p-1">
                          <div
                            className={`p-3 rounded-xl border border-white/[0.04] text-xs font-mono transition-all duration-200 ${getCellColor(
                              val,
                              isDiag
                            )}`}
                          >
                            {val}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
