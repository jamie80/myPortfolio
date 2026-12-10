type CategoryArtwork = {
  tile: string;
  heading: string;
};

// Each base category name shares its artwork across levels and occurrences.
export const categoryArtwork = new Map<string, CategoryArtwork>([
  [
    "Animals",
    {
      tile: "/images/categories/level1/animals.webp",
      heading: "/images/labels/categories/animals-label.webp",
    },
  ],
  [
    "Food",
    {
      tile: "/images/categories/level1/food.webp",
      heading: "/images/labels/categories/food-label.webp",
    },
  ],
  [
    "Colors",
    {
      tile: "/images/categories/level1/colors.webp",
      heading: "/images/labels/categories/colors-label.webp",
    },
  ],
  [
    "Numbers",
    {
      tile: "/images/categories/level1/numbers.webp",
      heading: "/images/labels/categories/numbers-label.webp",
    },
  ],
  [
    "Family",
    {
      tile: "/images/categories/level1/family.webp",
      heading: "/images/labels/categories/family-label.webp",
    },
  ],
  [
    "Body",
    {
      tile: "/images/categories/level1/body.webp",
      heading: "/images/labels/categories/body-label.webp",
    },
  ],
  [
    "Toys",
    {
      tile: "/images/categories/level1/toys.webp",
      heading: "/images/labels/categories/toys-label.webp",
    },
  ],
  [
    "Clothes",
    {
      tile: "/images/categories/level1/clothes.webp",
      heading: "/images/labels/categories/clothes-label.webp",
    },
  ],
]);
