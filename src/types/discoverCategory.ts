import { z } from "zod";

export const CategoryIconKeySchema = z.enum([
  "cpu",
  "coins",
  "wrench",
  "palette",
  "star",
]);
export type CategoryIconKey = z.infer<typeof CategoryIconKeySchema>;

export const DiscoverCategorySchema = z
  .object({
    id: z.string().trim().min(1),
    title: z.string().trim().min(1),
    description: z.string().trim().min(1),
    iconKey: CategoryIconKeySchema,
    status: z.enum(["available", "coming_soon"]),
    route: z.string().trim().min(1).nullable(),
    actionLabel: z.string().trim().min(1).nullable(),
  })
  .strict()
  .superRefine((category, context) => {
    if (category.status === "coming_soon" && (category.route !== null || category.actionLabel !== null)) {
      context.addIssue({
        code: "custom",
        path: ["status"],
        message: "Coming-soon categories must have null route and actionLabel values.",
      });
    }
    if (category.status === "available" && (!category.route || !category.actionLabel)) {
      context.addIssue({
        code: "custom",
        path: ["status"],
        message: "Available categories require a route and actionLabel.",
      });
    }
  });
export type DiscoverCategory = z.infer<typeof DiscoverCategorySchema>;

export const DiscoverCategoriesSchema = z.array(DiscoverCategorySchema).superRefine((categories, context) => {
  const ids = new Set<string>();
  categories.forEach((category, index) => {
    if (ids.has(category.id)) {
      context.addIssue({
        code: "custom",
        path: [index, "id"],
        message: "Discover category ids must be unique.",
      });
    }
    ids.add(category.id);
  });
});
