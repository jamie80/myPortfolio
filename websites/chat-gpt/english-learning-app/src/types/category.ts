export type LearningItem = {
  name: string;
  emoji?: string;
  image?: string;
};

export type CategoryName =
  | "Animals"
  | "Food"
  | "Colors"
  | "Numbers"
  | "Family"
  | "Body"
  | "Toys"
  | "Clothes";

export type Category = {
  name: CategoryName;
  emoji: string;
  description: string;
  level: number;
  colorIndex: number;
  words: LearningItem[];
};
