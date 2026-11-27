import { z } from 'zod';

export const createHouseholdSchema = z.object({
  name: z.string().min(2, 'Household name must be at least 2 characters').max(60, 'Household name exceeds 60 characters'),
  cityName: z.string().min(2).max(60).default('Delhi'),
  ownerDisplayName: z.string().min(2).max(50).default('Household Owner'),
});

export type CreateHouseholdRequest = z.infer<typeof createHouseholdSchema>;

export const joinHouseholdSchema = z.object({
  code: z.string().min(4, 'Invitation code must be provided').max(20),
  displayName: z.string().min(2, 'Display name must be at least 2 characters').max(50),
});

export type JoinHouseholdRequest = z.infer<typeof joinHouseholdSchema>;

export const updateMemberRoleSchema = z.object({
  newRole: z.enum(['admin', 'member'], {
    errorMap: () => ({ message: 'Role must be either "admin" or "member".' }),
  }),
});

export type UpdateMemberRoleRequest = z.infer<typeof updateMemberRoleSchema>;

export const createHouseholdTaskSchema = z.object({
  title: z.string().min(3, 'Task title must be at least 3 characters').max(120),
  description: z.string().max(300).optional(),
  category: z.enum(['air_filter', 'ventilation', 'commute', 'outdoor_safety', 'energy']).default('air_filter'),
  assignedToUserId: z.string().optional(),
  assignedToName: z.string().optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format').default(() => new Date().toISOString().split('T')[0]),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
});

export type CreateHouseholdTaskRequest = z.infer<typeof createHouseholdTaskSchema>;

export const updateHouseholdTaskSchema = createHouseholdTaskSchema.partial().extend({
  isCompleted: z.boolean().optional(),
});

export type UpdateHouseholdTaskRequest = z.infer<typeof updateHouseholdTaskSchema>;

export const createCommunityPostSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters').max(140),
  content: z.string().min(10, 'Post content must be at least 10 characters').max(1000),
  category: z.enum(['tip', 'hazard', 'question', 'milestone', 'general']).default('tip'),
});

export type CreateCommunityPostRequest = z.infer<typeof createCommunityPostSchema>;

export const reportCommunityPostSchema = z.object({
  reason: z.enum(['misleading_aqi', 'harassment', 'spam', 'unsafe_advice', 'other']),
  details: z.string().max(300).optional(),
});

export type ReportCommunityPostRequest = z.infer<typeof reportCommunityPostSchema>;

export const updateLeaderboardOptInSchema = z.object({
  isOptedIn: z.boolean(),
  displayName: z.string().min(2).max(40).optional(),
});

export type UpdateLeaderboardOptInRequest = z.infer<typeof updateLeaderboardOptInSchema>;

export const aiFamilySuggestionsSchema = z.object({
  cityName: z.string().default('Delhi'),
  hasVulnerableMembers: z.boolean().default(false),
  commuteMode: z.string().default('public_transit'),
});

export type AiFamilySuggestionsRequest = z.infer<typeof aiFamilySuggestionsSchema>;
