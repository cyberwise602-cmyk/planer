import { z } from "zod";

export const aiActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("create_task"),
    title: z.string().min(1).max(200),
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
    category: z.string().default("general"),
    estimatedMinutes: z.number().int().min(1).max(600).optional(),
  }),
  z.object({
    type: z.literal("create_goal"),
    title: z.string().min(1).max(200),
    category: z.string().default("personal_development"),
    firstStep: z.string().default(""),
    deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    targetValue: z.number().positive().default(100),
    unit: z.string().optional(),
  }),
  z.object({
    type: z.literal("create_habit"),
    title: z.string().min(1).max(160),
    frequency: z.enum(["daily", "weekly", "weekdays"]).default("daily"),
    category: z.string().default("personal"),
  }),
  z.object({
    type: z.literal("create_event"),
    title: z.string().min(1).max(200),
    startAt: z.string(),
    endAt: z.string(),
    allDay: z.boolean().default(false),
    category: z.string().default("personal"),
  }),
  z.object({
    type: z.literal("reschedule_task"),
    taskId: z.string().min(1),
    newDueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    reason: z.string().optional(),
  }),
]);

export const aiProposalSchema = z.object({
  summary: z.string().min(1).max(2000),
  actions: z.array(aiActionSchema).max(20),
});

export type AIProposedAction = z.infer<typeof aiActionSchema>;
export type AIProposalPayload = z.infer<typeof aiProposalSchema>;

export function getAIProviderStatus() {
  const provider = process.env.AI_PROVIDER?.trim().toLowerCase() || "";
  const apiKey = process.env.AI_API_KEY?.trim() || "";
  const model = process.env.AI_MODEL?.trim() || "";
  const configured = Boolean(provider && apiKey);
  return {
    configured,
    provider: configured ? provider : null,
    model: model || (provider === "openai" ? "gpt-4o-mini" : provider === "anthropic" ? "claude-3-5-sonnet-latest" : provider === "gemini" ? "gemini-2.0-flash" : null),
  };
}
