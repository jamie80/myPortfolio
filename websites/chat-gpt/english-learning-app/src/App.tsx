import { useState, useEffect, useRef, useCallback } from "react";
import type { PointerEvent } from "react";
import GameSummary, { GameLayout } from "./GameSummary";
import ProgressBar from "./ProgressBar";
import FittedText from "./FittedText";
import "./App.css";
import type { LearningItem, CategoryName } from "./types/category";
import { level1Categories } from "./data/level1";
import { level2Categories } from "./data/level2";
import { createRewardAudio } from "./rewardAudio";

const categoryColors = [
  { background: "#fff0d9", border: "#edc477" },
  { background: "#ffe5ed", border: "#e9a9bf" },
  { background: "#e2edff", border: "#a9c5ef" },
  { background: "#e1f6e9", border: "#a8d8b8" },
  { background: "#eee5ff", border: "#c5adeb" },
  { background: "#fff0e5", border: "#e9c1a2" },
  { background: "#e1f3f5", border: "#a5d1d7" },
  { background: "#f5e9f8", border: "#d6b5df" },
  { background: "#f5f0d9", border: "#d8cc8e" },
  { background: "#e8f0e1", border: "#b7cda5" },
  { background: "#fce8df", border: "#e5b6a4" },
  { background: "#e8e8fa", border: "#b8b8df" },
  { background: "#e4f0e8", border: "#a9cbb5" },
  { background: "#f9e8ef", border: "#dfb2c5" },
  { background: "#e7edf7", border: "#b5c5df" },
  { background: "#f4ebdf", border: "#d8c0a1" },
];

const levels = [
  {
    number: 1,
    name: "Beginner",
    image: "/images/levels/level1-owl.webp",
  },
  {
    number: 2,
    name: "Elementary",
    image: "/images/levels/level2-owl.webp",
  },
  {
    number: 3,
    name: "Pre-Intermediate",
    image: "/images/levels/level3-owl.webp",
  },
  {
    number: 4,
    name: "Intermediate",
    image: "/images/levels/level4-owl.webp",
  },
  {
    number: 5,
    name: "Upper-Intermediate",
    image: "/images/levels/level5-owl.webp",
  },
  {
    number: 6,
    name: "Advanced",
    image: "/images/levels/level6-owl.webp",
  },
];

const categories = [...level1Categories, ...level2Categories];

function shuffleArray(array: number[]) {
  const shuffled = [...array];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

function createAnswerOptions(correctItem: number, items: LearningItem[]) {
  const wrongAnswers = items
    .map((_, index) => index)
    .filter((index) => index !== correctItem);

  const randomWrongAnswers = shuffleArray(wrongAnswers).slice(0, 3);

  return shuffleArray([correctItem, ...randomWrongAnswers]);
}

type LearningImageProps = {
  item: LearningItem;
};

function LearningImage({ item }: LearningImageProps) {
  if (item.image) {
    return <img src={item.image} alt={item.name} />;
  }

  return <FittedText text={item.name} />;
}

type NavigationProps = {
  onHome: () => void;
  onCategories?: () => void;
  onWords?: () => void;
};

function Navigation({ onHome, onCategories, onWords }: NavigationProps) {
  const links = [
    { label: "Back to levels", image: "home.webp", action: onHome },
    { label: "Back to categories", image: "categories.webp", action: onCategories },
    { label: "Back to words", image: "nav-words.webp", action: onWords },
  ];

  return (
    <nav className="image-navigation" aria-label="Screen navigation">
      {links.map(({ label, image, action }) =>
        action && (
          <button
            key={image}
            type="button"
            className="image-menu-button image-nav-button"
            aria-label={label}
            onClick={action}
          >
            <img src={`/images/navigation/${image}`} alt="" />
          </button>
        ),
      )}
    </nav>
  );
}

const initialListenChooseResult = {
  selectedAnswer: null as number | null,
  correctCount: 0,
  incorrectCount: 0,
};

function App() {
  const [showLearning, setShowLearning] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<CategoryName | null>(
    "Animals",
  );
  const [selectedLevel, setSelectedLevel] = useState<number | null>(null);

  const selectedCategoryData = categories.find(
    (category) =>
      category.name === selectedCategory && category.level === selectedLevel,
  );
  const currentItems = selectedCategoryData?.words ?? [];

  const visibleCategories = categories.filter(
    (category) => category.level === selectedLevel,
  );
  const useCategoryImageButtons = selectedLevel === 1;
  const categoryGridClass = useCategoryImageButtons
    ? "category-image-grid"
    : "category-grid";
  const [rewardAudio] = useState(createRewardAudio);

  const speakWord = useCallback((word: string) => {
    if (!window.speechSynthesis || typeof SpeechSynthesisUtterance !== "function") return;

    rewardAudio.stop();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = "en-US";
    utterance.rate = 0.85;
    utterance.pitch = 1;

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }, [rewardAudio]);

  // QUIZ STATE

  const [quizOrder, setQuizOrder] = useState<number[]>([]);
  const [questionPosition, setQuestionPosition] = useState(0);

  const [answerOptions, setAnswerOptions] = useState<number[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);

  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);

  // LISTEN & CHOOSE STATE
  const [listenChooseOrder, setListenChooseOrder] = useState<number[]>([]);
  const [listenChoosePosition, setListenChoosePosition] = useState(0);
  const [listenChooseOptions, setListenChooseOptions] = useState<number[][]>([]);
  const [listenChooseResult, setListenChooseResult] = useState(initialListenChooseResult);
  const listenChooseSpeechTimer = useRef<number | undefined>(undefined);
  const {
    selectedAnswer: listenChooseSelectedAnswer,
    correctCount: listenChooseCorrectCount,
    incorrectCount: listenChooseIncorrectCount,
  } = listenChooseResult;

  const [showMatch, setShowMatch] = useState(false);
  const [matchOrder, setMatchOrder] = useState<number[]>([]);
  const [matchRound, setMatchRound] = useState(0);
  const [matchedItems, setMatchedItems] = useState<number[]>([]);
  const matchGrid = useRef<HTMLDivElement>(null);
  const matchDrag = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    offsetY: number;
  } | null>(null);
  const [matchWords, setMatchWords] = useState<number[]>([]);
  const [matchRoundComplete, setMatchRoundComplete] = useState(false);
  const [matchCorrectCount, setMatchCorrectCount] = useState(0);
  const [matchIncorrectCount, setMatchIncorrectCount] = useState(0);
  const [matchIncorrectItem, setMatchIncorrectItem] = useState<number | null>(null);
  const [showMatchResults, setShowMatchResults] = useState(false);
  const showListenChoose =
    showLearning &&
    !showMatch &&
    !showMatchResults &&
    listenChooseOrder.length > 0;
  const showListenChooseQuestion =
    showListenChoose && listenChoosePosition < listenChooseOrder.length;
  const activeListenChooseWord =
    showListenChooseQuestion && listenChooseSelectedAnswer === null
      ? currentItems[listenChooseOrder[listenChoosePosition]]?.name
      : undefined;

  const clearListenChooseSpeechTimer = useCallback(() => {
    window.clearTimeout(listenChooseSpeechTimer.current);
    listenChooseSpeechTimer.current = undefined;
  }, []);

  const stopListenChooseSpeech = useCallback(() => {
    clearListenChooseSpeechTimer();
    window.speechSynthesis?.cancel();
  }, [clearListenChooseSpeechTimer]);

  useEffect(() => {
    if (!activeListenChooseWord) return;

    listenChooseSpeechTimer.current = window.setTimeout(() => {
      listenChooseSpeechTimer.current = undefined;
      speakWord(activeListenChooseWord);
    }, 300);

    return stopListenChooseSpeech;
  }, [activeListenChooseWord, listenChoosePosition, speakWord, stopListenChooseSpeech]);

  const resetQuiz = () => {
    setQuizOrder([]);
    setQuestionPosition(0);
    setAnswerOptions([]);
    setSelectedAnswer(null);
    setCorrectCount(0);
    setIncorrectCount(0);
  };

  const resetListenChoose = () => {
    rewardAudio.stop();
    setListenChooseOrder([]);
    setListenChoosePosition(0);
    setListenChooseOptions([]);
    setListenChooseResult(initialListenChooseResult);
  };

  const resetMatch = () => {
    setShowMatch(false);
    setShowMatchResults(false);
    setMatchOrder([]);
    setMatchRound(0);
    setMatchedItems([]);
    setMatchWords([]);
    setMatchRoundComplete(false);
    setMatchCorrectCount(0);
    setMatchIncorrectCount(0);
    setMatchIncorrectItem(null);
  };

  const goToWords = () => {
    stopListenChooseSpeech();
    resetQuiz();
    resetListenChoose();
    resetMatch();
  };

  const goToCategories = () => {
    goToWords();
    setShowLearning(false);
    setSelectedCategory(null);
  };

  const goHome = () => {
    goToCategories();
    setSelectedLevel(null);
  };

  const matchTotalAttempts = matchCorrectCount + matchIncorrectCount;

  const startQuiz = () => {
    rewardAudio.stop();
    rewardAudio.unlock();
    const randomOrder = shuffleArray(currentItems.map((_, index) => index));

    setQuizOrder(randomOrder);
    setQuestionPosition(0);
    setSelectedAnswer(null);
    setCorrectCount(0);
    setIncorrectCount(0);

    setAnswerOptions(createAnswerOptions(randomOrder[0], currentItems));
  };

  const startListenChoose = () => {
    rewardAudio.stop();
    rewardAudio.unlock();
    const questionCount = Math.min(8, currentItems.length);
    const randomOrder = shuffleArray(
      currentItems.map((_, index) => index),
    ).slice(0, questionCount);

    setListenChooseOrder(randomOrder);
    setListenChoosePosition(0);
    setListenChooseOptions(
      randomOrder.map((correctItem) =>
        createAnswerOptions(correctItem, currentItems),
      ),
    );
    setListenChooseResult(initialListenChooseResult);
  };

  const chooseListenChooseAnswer = (answer: number) => {
    if (
      listenChooseSelectedAnswer !== null ||
      listenChooseOrder.length === 0 ||
      listenChoosePosition >= listenChooseOrder.length
    ) {
      return;
    }

    stopListenChooseSpeech();
    const correct = answer === listenChooseOrder[listenChoosePosition];
    setListenChooseResult((result) => {
      if (result.selectedAnswer !== null) return result;

      return {
        selectedAnswer: answer,
        correctCount: result.correctCount + (correct ? 1 : 0),
        incorrectCount: result.incorrectCount + (correct ? 0 : 1),
      };
    });
    if (correct) rewardAudio.unlock();
    else rewardAudio.playIncorrectSound();
  };

  useEffect(() => {
    if (
      selectedAnswer === null ||
      questionPosition >= quizOrder.length ||
      !selectedCategoryData
    ) return;

    const timer = setTimeout(() => {
      const nextPosition = questionPosition + 1;
      setQuestionPosition(nextPosition);

      if (nextPosition < quizOrder.length) {
        setAnswerOptions(
          createAnswerOptions(quizOrder[nextPosition], selectedCategoryData.words),
        );
      }

      setSelectedAnswer(null);
    }, 1000);

    return () => clearTimeout(timer);
  }, [selectedAnswer, questionPosition, quizOrder, selectedCategoryData]);

  useEffect(() => {
    if (listenChooseSelectedAnswer === null) return;

    const timer = setTimeout(() => {
      setListenChoosePosition((position) => position + 1);
      setListenChooseResult((result) => ({ ...result, selectedAnswer: null }));
    }, 1000);

    return () => clearTimeout(timer);
  }, [listenChooseSelectedAnswer]);

  useEffect(() => () => rewardAudio.dispose(), [rewardAudio]);

  useEffect(() => {
    if (!showMatch || !matchRoundComplete) {
      return;
    }

    const timer = setTimeout(() => {
      const nextRound = matchRound + 1;
      const nextWords = matchOrder.slice(nextRound * 4, nextRound * 4 + 4);

      if (nextWords.length > 0) {
        setMatchRound(nextRound);
        setMatchedItems([]);
        setMatchWords(shuffleArray(nextWords));
        setMatchRoundComplete(false);
      } else {
        setShowMatch(false);
        setMatchRoundComplete(false);
        setShowMatchResults(true);
      }
    }, 1200);

    return () => clearTimeout(timer);
  }, [showMatch, matchRoundComplete, matchRound, matchOrder]);

  useEffect(() => {
    if (!showMatch) matchDrag.current = null;
  }, [showMatch]);

  const startMatch = () => {
    rewardAudio.stop();
    rewardAudio.unlock();
    const randomOrder = shuffleArray(currentItems.map((_, index) => index));

    setShowMatchResults(false);
    setMatchOrder(randomOrder);
    setMatchRound(0);
    setMatchedItems([]);
    setMatchCorrectCount(0);
    setMatchIncorrectCount(0);
    setMatchIncorrectItem(null);
    setMatchWords(shuffleArray(randomOrder.slice(0, 4)));
    setShowMatch(true);
  };

  const startMatchDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || matchDrag.current) return;

    const word = event.currentTarget;
    word.setPointerCapture(event.pointerId);
    matchDrag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offsetY: event.clientY - word.getBoundingClientRect().top,
    };
    word.classList.add("dragging");
    setMatchIncorrectItem(null);
  };

  const moveMatchDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = matchDrag.current;
    if (drag?.pointerId !== event.pointerId) return;

    event.currentTarget.style.translate =
      `${event.clientX - drag.startX}px ${event.clientY - drag.startY}px`;
  };

  const finishMatchDrag = (
    event: PointerEvent<HTMLDivElement>,
    wordIndex?: number,
  ) => {
    const drag = matchDrag.current;
    if (drag?.pointerId !== event.pointerId) return;

    matchDrag.current = null;
    event.currentTarget.classList.remove("dragging");
    event.currentTarget.style.translate = "";
    if (wordIndex === undefined || !matchGrid.current) return;

    const { clientX, clientY } = event;
    const zones = matchGrid.current.querySelectorAll<HTMLElement>("[data-match-index]");

    // The lower row takes precedence from the top of its answer field onward.
    // Each column is limited to the visible width of its answer field.
    for (const zone of Array.from(zones).reverse()) {
      const { left, right, top, bottom, height } = zone.getBoundingClientRect();
      if (clientX < left || clientX >= right || clientY < top) continue;
      if (clientY > bottom && clientY - drag.offsetY > top + height / 2) return;

      const itemIndex = Number(zone.dataset.matchIndex);
      if (matchedItems.includes(itemIndex)) return;
      if (wordIndex !== itemIndex) {
        setMatchIncorrectCount((prev) => prev + 1);
        setMatchIncorrectItem(itemIndex);
        rewardAudio.playIncorrectSound();
        return;
      }

      const newMatchedItems = [...matchedItems, itemIndex];
      setMatchedItems(newMatchedItems);
      setMatchCorrectCount((prev) => prev + 1);
      speakWord(currentItems[itemIndex].name);
      if (matchWords.every((word) => newMatchedItems.includes(word))) {
        setMatchRoundComplete(true);
      }
      return;
    }
  };

  if (showLearning) {
    const quizImage = "/images/games/quiz.webp";
    const matchImage = "/images/games/match.webp";
    const listenChooseImage = "/images/games/listen-and-choose.webp";
    const games = [
      { name: "Quiz", image: quizImage, start: startQuiz },
      { name: "Match", image: matchImage, start: startMatch },
      {
        name: "Listen and Choose",
        image: listenChooseImage,
        start: startListenChoose,
      },
    ];

    const showWords =
      quizOrder.length === 0 &&
      listenChooseOrder.length === 0 &&
      !showMatch &&
      !showMatchResults;

    const showQuizQuestion =
      !showMatch &&
      !showMatchResults &&
      listenChooseOrder.length === 0 &&
      quizOrder.length > 0 &&
      questionPosition < quizOrder.length;

    const answeredQuizQuestions = questionPosition + Number(selectedAnswer !== null);
    const answeredListenChooseQuestions = listenChooseCorrectCount + listenChooseIncorrectCount;

    const showQuizSummary =
      !showMatch &&
      !showMatchResults &&
      !showListenChoose &&
      quizOrder.length > 0 &&
      !showQuizQuestion;
    const showGameSummary =
      showMatchResults || showQuizSummary || (showListenChoose && !showListenChooseQuestion);

    const quizHeading = { title: "Quiz", image: quizImage };
    const matchHeading = { title: "Match", image: matchImage };
    const listenChooseHeading = { title: "Listen & Choose", image: listenChooseImage };

    const gameNavigation = (
      <Navigation
        onHome={goHome}
        onCategories={goToCategories}
        onWords={goToWords}
      />
    );
    const matchedPairCount = matchRound * 4 + matchedItems.length;

    return (
      <main
        className={
          showGameSummary
            ? "app app-menu app-game-summary"
            : showWords
              ? "app app-menu app-words"
              : showQuizQuestion
                ? "app app-menu app-quiz"
                : showMatch
                  ? "app app-menu app-match"
                  : showListenChoose
                    ? "app app-menu app-listen-choose"
                    : "app"
        }
      >
        <header className="header">
          <img
            className="logo"
            src="/images/brand/kedumi-logo-main.png"
            alt="Kedumi"
          />
        </header>

        <section className="learning-page">
          {showMatch ? (
            <GameLayout navigation={gameNavigation} heading={matchHeading}>
              <div className="match-game">
                <div className="learning-stats">
                  <span>✓ {matchCorrectCount}</span>
                  <span>✕ {matchIncorrectCount}</span>
                </div>
                <ProgressBar completed={matchedPairCount} total={matchOrder.length} />
                <div className="match-grid" ref={matchGrid}>
                  {matchOrder
                    .slice(matchRound * 4, matchRound * 4 + 4)
                    .map((itemIndex) => (
                      <div className="match-card" key={itemIndex}>
                        <div className="match-image">
                          <LearningImage item={currentItems[itemIndex]} />
                        </div>

                        <div
                          className={`match-drop-zone ${
                            matchedItems.includes(itemIndex)
                              ? "matched"
                              : matchIncorrectItem === itemIndex
                                ? "incorrect"
                                : ""
                          }`}
                          data-match-index={itemIndex}
                        >
                          {matchedItems.includes(itemIndex) && (
                            <FittedText text={currentItems[itemIndex].name} />
                          )}
                        </div>
                      </div>
                    ))}
                </div>
                <div className="match-words">
                  {matchWords.map((itemIndex) => (
                    <div
                      className="match-word"
                      key={itemIndex}
                      data-matched={matchedItems.includes(itemIndex)}
                      inert={matchedItems.includes(itemIndex)}
                      onPointerDown={startMatchDrag}
                      onPointerMove={moveMatchDrag}
                      onPointerUp={(event) => finishMatchDrag(event, itemIndex)}
                      onPointerCancel={finishMatchDrag}
                      onLostPointerCapture={finishMatchDrag}
                    >
                      <FittedText text={currentItems[itemIndex].name} />
                    </div>
                  ))}
                </div>
              </div>
            </GameLayout>
          ) : showMatchResults ? (
            <GameSummary
              navigation={gameNavigation}
              heading={matchHeading}
              correctCount={matchCorrectCount}
              incorrectCount={matchIncorrectCount}
              totalCount={matchTotalAttempts}
              onReplay={startMatch}
              rewardAudio={rewardAudio}
            />
          ) : showListenChooseQuestion ? (
            <GameLayout
              navigation={gameNavigation}
              heading={listenChooseHeading}
            >
              <div className="quiz listen-choose-game">
                <div className="learning-stats" aria-live="polite">
                  <span>✓ {listenChooseCorrectCount}</span>
                  <span>✕ {listenChooseIncorrectCount}</span>
                </div>
                <ProgressBar
                  completed={answeredListenChooseQuestions}
                  total={listenChooseOrder.length}
                />

                <button
                  className="image-menu-button listen-speaker"
                  type="button"
                  aria-label="Listen"
                  onClick={() => {
                    if (!activeListenChooseWord) return;
                    clearListenChooseSpeechTimer();
                    speakWord(activeListenChooseWord);
                  }}
                >
                  <img src="/images/games/listen-speaker.webp" alt="" />
                </button>

                <div className="quiz-answers listen-choose-answers">
                  {(listenChooseOptions[listenChoosePosition] ?? []).map(
                    (itemIndex) => {
                      const correctItem =
                        listenChooseOrder[listenChoosePosition];
                      const answerClass =
                        listenChooseSelectedAnswer === null
                          ? ""
                          : itemIndex === correctItem
                            ? "correct"
                            : itemIndex === listenChooseSelectedAnswer
                              ? "incorrect"
                              : "";

                      return (
                        <button
                          key={itemIndex}
                          type="button"
                          className={answerClass}
                          disabled={listenChooseSelectedAnswer !== null}
                          onClick={() => chooseListenChooseAnswer(itemIndex)}
                          aria-label={currentItems[itemIndex].name}
                        >
                          <LearningImage item={currentItems[itemIndex]} />
                        </button>
                      );
                    },
                  )}
                </div>

              </div>
            </GameLayout>
          ) : showListenChoose ? (
            <GameSummary
              navigation={gameNavigation}
              heading={listenChooseHeading}
              correctCount={listenChooseCorrectCount}
              incorrectCount={listenChooseIncorrectCount}
              totalCount={listenChooseOrder.length}
              onReplay={startListenChoose}
              rewardAudio={rewardAudio}
            />
          ) : showQuizQuestion ? (
            <GameLayout navigation={gameNavigation} heading={quizHeading}>
              <div className="quiz">
                <div className="learning-stats">
                  <span>✓ {correctCount}</span>
                  <span>✕ {incorrectCount}</span>
                </div>

                <ProgressBar completed={answeredQuizQuestions} total={quizOrder.length} />

                <div className="quiz-image">
                  <LearningImage
                    item={currentItems[quizOrder[questionPosition]]}
                  />
                </div>

                <div className="quiz-answers">
                  {answerOptions.map((animalIndex) => (
                    <button
                      key={animalIndex}
                      className={
                        selectedAnswer !== null
                          ? animalIndex === quizOrder[questionPosition]
                            ? "correct"
                            : animalIndex === selectedAnswer
                              ? "incorrect"
                              : ""
                          : ""
                      }
                      onClick={() => {
                        if (selectedAnswer !== null) return;

                        setSelectedAnswer(animalIndex);

                        if (animalIndex === quizOrder[questionPosition]) {
                          setCorrectCount((count) => count + 1);

                          speakWord(currentItems[animalIndex].name);
                        } else {
                          setIncorrectCount((count) => count + 1);
                          rewardAudio.playIncorrectSound();
                        }
                      }}
                    >
                      <FittedText text={currentItems[animalIndex].name} />

                      {selectedAnswer !== null &&
                        animalIndex === quizOrder[questionPosition] && (
                          <span className="quiz-answer-icon">✓</span>
                        )}

                      {selectedAnswer !== null &&
                        animalIndex === selectedAnswer &&
                        animalIndex !== quizOrder[questionPosition] && (
                          <span className="quiz-answer-icon">✕</span>
                        )}
                    </button>
                  ))}
                </div>
              </div>
            </GameLayout>
          ) : showQuizSummary ? (
            <GameSummary
              navigation={gameNavigation}
              heading={quizHeading}
              correctCount={correctCount}
              incorrectCount={incorrectCount}
              totalCount={quizOrder.length}
              onReplay={startQuiz}
              rewardAudio={rewardAudio}
            />
          ) : (
            <div className="words-workspace">
              <section aria-labelledby="words-heading">
                <div className="categories-heading graphic-heading workspace-heading">
                  <Navigation onHome={goHome} onCategories={goToCategories} />
                  <h1 id="words-heading">
                    {selectedCategoryData?.labelImage ? (
                      <img
                        className="heading-label"
                        src={selectedCategoryData.labelImage}
                        alt={selectedCategoryData.name}
                        width={768}
                        height={256}
                      />
                    ) : (
                      selectedCategoryData?.name
                    )}
                  </h1>
                </div>
                <div className="word-grid">
                  {currentItems.map((item) => (
                    <button
                      type="button"
                      className="image-menu-button word-pronunciation"
                      key={item.name}
                      onClick={() => speakWord(item.name)}
                    >
                      {item.image && (
                        <span className="word-illustration">
                          <img src={item.image} alt="" />
                        </span>
                      )}
                      <span className="word-name-plaque">
                        <FittedText text={item.name} />
                      </span>
                    </button>
                  ))}
                </div>
              </section>
              <section aria-label="Games">
                <div className="game-buttons">
                  {games.map((game) => (
                    <button
                      type="button"
                      className="image-menu-button"
                      aria-label={game.name}
                      key={game.name}
                      onClick={game.start}
                    >
                      <img src={game.image} alt="" width={768} height={256} />
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )}
        </section>
      </main>
    );
  }

  return (
    <main
      className={`app app-menu${selectedLevel === null ? " app-home" : " app-categories"}`}
    >
      <header className="header">
        <img
          className="logo"
          src="/images/brand/kedumi-logo-main.png"
          alt="Kedumi"
        />
      </header>

      <section className="categories">
        {selectedLevel !== null && (
          <div className="categories-heading graphic-heading">
            <Navigation onHome={goHome} />
            <h1>
              <img
                className="heading-label"
                src={`/images/labels/level${selectedLevel}-label.webp`}
                alt={`Level ${selectedLevel}`}
                width={768}
                height={256}
              />
            </h1>
            {!useCategoryImageButtons && <p>Choose a category</p>}
          </div>
        )}

        <div
          className={selectedLevel === null ? "level-grid" : categoryGridClass}
        >
          {selectedLevel === null
            ? levels.map((level) => (
                <button
                  type="button"
                  className="image-menu-button"
                  aria-label={`Level ${level.number}: ${level.name}`}
                  key={level.number}
                  onClick={() => {
                    setSelectedLevel(level.number);
                  }}
                >
                  <img src={level.image} alt="" width={768} height={702} />
                </button>
              ))
            : visibleCategories.map((category) => {
                const openCategory = () => {
                  setSelectedCategory(category.name);
                  setShowLearning(true);
                };

                if (useCategoryImageButtons && category.image) {
                  return (
                    <button
                      type="button"
                      className="image-menu-button"
                      aria-label={category.name}
                      key={category.name}
                      onClick={openCategory}
                    >
                      <img src={category.image} alt="" />
                    </button>
                  );
                }

                return (
                  <article
                    className="category-card"
                    style={{
                      backgroundColor:
                        categoryColors[category.colorIndex].background,
                      borderColor: categoryColors[category.colorIndex].border,
                    }}
                    key={category.name}
                    onClick={openCategory}
                  >
                    {category.image && (
                      <img
                        className="category-image"
                        src={category.image}
                        alt=""
                      />
                    )}
                    <h3>{category.name}</h3>
                  </article>
                );
              })}
        </div>
      </section>

      {selectedLevel !== null && !useCategoryImageButtons && (
        <footer>
          <p>Made for curious minds 💛</p>
        </footer>
      )}
    </main>
  );
}

export default App;
