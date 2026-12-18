import {
  pgTable,
  text,
  integer,
  doublePrecision,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";
import type { HousePlan } from "@/types/architecture";

export const projects = pgTable("projects", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  buildingType: text("building_type").notNull().default("villa"),
  plotWidth: doublePrecision("plot_width").notNull().default(40),
  plotLength: doublePrecision("plot_length").notNull().default(60),
  measurementUnit: text("measurement_unit").notNull().default("ft"),
  totalFloors: integer("total_floors").notNull().default(2),
  ceilingHeight: doublePrecision("ceiling_height").notNull().default(10),
  totalArea: doublePrecision("total_area").notNull().default(0),
  planJson: jsonb("plan_json").$type<HousePlan>().notNull(),
  thumbnailData: text("thumbnail_data"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const projectVersions = pgTable("project_versions", {
  id: text("id").primaryKey(),
  projectId: text("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  versionNumber: integer("version_number").notNull(),
  label: text("label").notNull(),
  planJson: jsonb("plan_json").$type<HousePlan>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const customAssets = pgTable("custom_assets", {
  id: text("id").primaryKey(),
  projectId: text("project_id").references(() => projects.id, {
    onDelete: "set null",
  }),
  name: text("name").notNull(),
  category: text("category").notNull(),
  format: text("format").notNull().default("glb"),
  fileSizeBytes: integer("file_size_bytes").notNull().default(0),
  dimensions: jsonb("dimensions")
    .$type<{ width: number; depth: number; height: number }>()
    .notNull(),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type ProjectRow = typeof projects.$inferSelect;
export type NewProjectRow = typeof projects.$inferInsert;
export type ProjectVersionRow = typeof projectVersions.$inferSelect;
export type CustomAssetRow = typeof customAssets.$inferSelect;
