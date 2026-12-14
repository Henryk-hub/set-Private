export type CategoryIconKey = "cpu" | "coins" | "wrench" | "palette" | "star";

export interface DiscoverCategory {
  id: string;
  title: string;
  description: string;
  iconKey: CategoryIconKey;
  status: "available" | "coming_soon";
  route: string | null;
  actionLabel: string | null;
}
