import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  originalFileName: text("original_file_name").notNull(),
  fileSize: integer("file_size").notNull(),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
  extractedPath: text("extracted_path"),
  status: text("status").notNull().default("uploading"), // uploading, extracting, ready, error, paused, resuming
  projectType: text("project_type").notNull().default("web"), // web, mobile, backend
  uploadFolder: text("upload_folder").notNull(), // uploads/web, uploads/mobile, uploads/backend
  folderName: text("folder_name"), // Original folder name (nefes21org, nefes21com, kisiselgelisimtv)
  uploadProgress: integer("upload_progress").default(0),
  totalFiles: integer("total_files").default(0),
  processedFiles: integer("processed_files").default(0),
  resumeToken: text("resume_token"), // For resumable uploads
  chunkSize: integer("chunk_size").default(5242880), // 5MB chunks
  uploadSession: text("upload_session"), // Unique session ID
});

export const uploadChunks = pgTable("upload_chunks", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull(),
  chunkIndex: integer("chunk_index").notNull(),
  chunkSize: integer("chunk_size").notNull(),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
  filePath: text("file_path").notNull(),
  isCompleted: boolean("is_completed").default(false),
});

export const mergedProjects = pgTable("merged_projects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  webProjectId: integer("web_project_id"),
  mobileProjectId: integer("mobile_project_id"),
  backendProjectId: integer("backend_project_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  status: text("status").notNull().default("pending"), // pending, analyzing, ready, error
  analysisResult: text("analysis_result"), // JSON analysis results
  databaseSchema: text("database_schema"), // Generated database schema
  recommendations: text("recommendations"), // AI recommendations
});

export const projectFiles = pgTable("project_files", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull(),
  path: text("path").notNull(),
  name: text("name").notNull(),
  type: text("type").notNull(), // file, directory
  mimeType: text("mime_type"),
  size: integer("size"),
  content: text("content"),
  parentPath: text("parent_path"),
});

export const insertProjectSchema = createInsertSchema(projects).omit({
  id: true,
  uploadedAt: true,
});

export const insertProjectFileSchema = createInsertSchema(projectFiles).omit({
  id: true,
});

export const insertUploadChunkSchema = createInsertSchema(uploadChunks).omit({
  id: true,
  uploadedAt: true,
});

export const insertMergedProjectSchema = createInsertSchema(mergedProjects).omit({
  id: true,
  createdAt: true,
});

export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projects.$inferSelect;
export type InsertProjectFile = z.infer<typeof insertProjectFileSchema>;
export type ProjectFile = typeof projectFiles.$inferSelect;
export type InsertUploadChunk = z.infer<typeof insertUploadChunkSchema>;
export type UploadChunk = typeof uploadChunks.$inferSelect;
export type InsertMergedProject = z.infer<typeof insertMergedProjectSchema>;
export type MergedProject = typeof mergedProjects.$inferSelect;
