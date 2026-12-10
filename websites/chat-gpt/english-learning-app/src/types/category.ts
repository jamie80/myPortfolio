export type LearningItem = {
  name: string;
  image?: string;
};

export type DifficultyLevel = 1 | 2 | 3 | 4 | 5 | 6;

export type Category = {
  id: string;
  name: string;
  occurrence: number;
  description: string;
  level: DifficultyLevel;
  words: LearningItem[];
};

export function getCategoryDisplayName({ name, occurrence }: Category) {
  return occurrence > 1 ? `${name} (${occurrence})` : name;
}
