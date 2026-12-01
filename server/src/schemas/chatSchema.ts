import { z } from 'zod';

const taskSummarySchema = z.object({
  id: z.string().max(64),
  title: z.string().max(200),
  courseName: z.string().max(120),
  deadline: z.string().max(32),
  deadlineLabel: z.string().max(64),
  priority: z.enum(['rendah', 'sedang', 'tinggi']),
  status: z.enum(['belum', 'dikerjakan', 'selesai']),
});

const courseSummarySchema = z.object({
  id: z.string().max(64),
  name: z.string().max(120),
  dayName: z.string().max(20),
  start: z.string().max(10),
  end: z.string().max(10),
  room: z.string().max(100),
  isToday: z.boolean(),
  isOngoing: z.boolean(),
});

const pomodoroSummarySchema = z.object({
  todayMinutes: z.number().min(0),
  todaySessions: z.number().min(0),
  weeklyMinutes: z.number().min(0),
  weeklyHours: z.number().min(0),
  totalSessions: z.number().min(0),
  dailyBreakdown: z
    .array(
      z.object({
        label: z.string().max(20),
        minutes: z.number().min(0),
      }),
    )
    .max(14),
});

export const studyContextSchema = z.object({
  currentDateLabel: z.string().max(80),
  currentTime: z.string().max(16),
  todayDayName: z.string().max(20),
  tasks: z.array(taskSummarySchema).max(100),
  courses: z.array(courseSummarySchema).max(50),
  pomodoro: pomodoroSummarySchema,
  taskStats: z.object({
    total: z.number().min(0),
    pending: z.number().min(0),
    inProgress: z.number().min(0),
    done: z.number().min(0),
  }),
});

export const historyItemSchema = z.object({
  role: z.enum(['user', 'model']),
  text: z.string().trim().min(1).max(8000),
});

export const chatRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, 'Pesan tidak boleh kosong.')
    .max(4000, 'Pesan terlalu panjang (maksimal 4000 karakter).'),
  history: z.array(historyItemSchema).max(20).optional().default([]),
  context: studyContextSchema.optional(),
});

export type StudyContextPayload = z.infer<typeof studyContextSchema>;
export type ChatHistoryItem = z.infer<typeof historyItemSchema>;
export type ChatRequestBody = z.infer<typeof chatRequestSchema>;
