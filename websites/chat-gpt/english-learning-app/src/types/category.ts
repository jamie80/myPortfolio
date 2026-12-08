export type LearningItem = {
  name: string;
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
  description: string;
  level: number;
  colorIndex: number;
  image?: string;
  labelImage?: string;
  words: LearningItem[];
};
