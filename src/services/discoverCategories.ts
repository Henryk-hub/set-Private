import { runService } from "./serviceResult.ts";
import {
  DiscoverCategoriesSchema,
  type DiscoverCategory,
} from "../types/discoverCategory.ts";
import type { ServiceResult } from "../types/assessment.ts";

export const MOCK_DISCOVER_CATEGORIES: DiscoverCategory[] = DiscoverCategoriesSchema.parse([
  {
    id: "technology",
    title: "Technology",
    description: "Explore coding, devices, AI and how digital things work.",
    iconKey: "cpu",
    status: "coming_soon",
    route: null,
    actionLabel: null,
  },
  {
    id: "finance",
    title: "Finance",
    description: "Learn about money, saving, budgeting and how businesses earn it.",
    iconKey: "coins",
    status: "coming_soon",
    route: null,
    actionLabel: null,
  },
  {
    id: "skills",
    title: "Skills",
    description: "Build practical abilities you can use now, from making things to working with people.",
    iconKey: "wrench",
    status: "coming_soon",
    route: null,
    actionLabel: null,
  },
  {
    id: "hobbies",
    title: "Hobbies",
    description: "Try activities you enjoy in your free time and see where they lead.",
    iconKey: "palette",
    status: "coming_soon",
    route: null,
    actionLabel: null,
  },
  {
    id: "talents",
    title: "Talents",
    description: "Notice what you are naturally good at and find ways to use it.",
    iconKey: "star",
    status: "coming_soon",
    route: null,
    actionLabel: null,
  },
]);

type DiscoverCategoriesLoader = () => Promise<unknown>;
let testLoader: DiscoverCategoriesLoader | null = null;

/** Returns the mock Discover topics in the contract order. */
export function getDiscoverCategories(): Promise<ServiceResult<DiscoverCategory[]>> {
  return runService(async () => {
    const data = testLoader ? await testLoader() : MOCK_DISCOVER_CATEGORIES;
    return DiscoverCategoriesSchema.parse(data);
  });
}

/** Test seam for loading, empty, and error hook states. */
export function setDiscoverCategoriesLoaderForTests(loader: DiscoverCategoriesLoader | null): void {
  testLoader = loader;
}
