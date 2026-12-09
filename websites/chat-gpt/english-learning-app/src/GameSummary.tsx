import { useEffect } from "react";
import type { ReactNode } from "react";
import type { createRewardAudio } from "./rewardAudio";

type GameLayoutProps = {
  navigation: ReactNode;
  heading: { title: string; image: string };
  children: ReactNode;
};

export function GameLayout({ navigation, heading, children }: GameLayoutProps) {
  return (
    <div className="game-layout">
      {navigation}
      <h2 className="game-title">
        <img src={heading.image} alt={heading.title} width={768} height={256} />
      </h2>
      {children}
    </div>
  );
}

type GameSummaryProps = Omit<GameLayoutProps, "children"> & {
  correctCount: number;
  incorrectCount: number;
  questionCount: number;
  onReplay: () => void;
  rewardAudio: ReturnType<typeof createRewardAudio>;
};

export default function GameSummary({
  navigation,
  heading,
  correctCount,
  incorrectCount,
  questionCount,
  onReplay,
  rewardAudio,
}: GameSummaryProps) {
  const percentage = questionCount > 0 ? (correctCount / questionCount) * 100 : 0;
  const stars = percentage >= 80 ? 3 : percentage >= 50 ? 2 : 1;

  useEffect(() => {
    rewardAudio.play(stars);
    return () => rewardAudio.stop();
  }, [stars, rewardAudio]);

  return (
    <GameLayout navigation={navigation} heading={heading}>
      <div className="summary game-summary">
        <div
          className="summary-stars"
          role="img"
          aria-label={`${stars} out of 3 stars`}
        >
          {[1, 2, 3].map((star) => {
            const earned = star <= stars;
            return (
              <img
                key={star}
                className={earned ? "summary-star-earned" : undefined}
                src={earned
                  ? "/images/games/star-gold.webp"
                  : "/images/games/star-inactive.webp"}
                alt=""
                width={256}
                height={256}
              />
            );
          })}
        </div>
        <div className="summary-stats">
          <div>
            <span>{"\u2713"}</span>
            <strong>{correctCount}</strong>
          </div>
          <div>
            <span>{"\u2715"}</span>
            <strong>{incorrectCount}</strong>
          </div>
        </div>
        <div className="summary-percentage">
          <strong>{Math.round(percentage)}%</strong>
        </div>
        <button
          className="image-menu-button summary-replay"
          type="button"
          aria-label="Play again"
          onClick={onReplay}
        >
          <img src="/images/games/play-again.webp" alt="" width={840} height={280} />
        </button>
      </div>
    </GameLayout>
  );
}
