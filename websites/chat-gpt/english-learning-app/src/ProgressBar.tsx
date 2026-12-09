type ProgressBarProps = {
  completed: number;
  total: number;
};

export default function ProgressBar({ completed, total }: ProgressBarProps) {
  const maximum = Number.isFinite(total) ? Math.max(0, Math.trunc(total)) : 0;
  const current = Number.isFinite(completed)
    ? Math.min(maximum, Math.max(0, Math.trunc(completed)))
    : 0;
  const percentage = maximum > 0 ? (current / maximum) * 100 : 0;
  const counter = `${current} / ${maximum}`;

  return (
    <div className="progress-bar">
      <div className="progress-bar-counter" aria-hidden="true">{counter}</div>
      <div
        className="progress-bar-frame"
        role="progressbar"
        aria-label="Game progress"
        aria-valuemin={0}
        aria-valuemax={Math.max(1, maximum)}
        aria-valuenow={current}
        aria-valuetext={counter}
      >
        <div className="progress-bar-track">
          <div className="progress-bar-fill" style={{ width: `${percentage}%` }} />
        </div>
      </div>
    </div>
  );
}
