import { z } from "zod";
import {
  applicationStatuses,
  jobStatuses,
  suburbs,
  trades,
} from "@/lib/constants";

export const applicationSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(8).max(30),
  email: z.email(),
  password: z.string().min(10).max(72),
  tradeType: z.enum(trades),
  suburbs: z.array(z.enum(suburbs)).min(1),
});

export const jobSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(5000),
  duration: z.string().trim().min(1).max(120),
  rate: z.coerce.number().positive().max(1000000),
  area: z.string().trim().min(2).max(160),
  address: z.string().trim().min(5).max(300),
  clientPhone: z.string().trim().min(8).max(30),
});

export const applicationUpdateSchema = z.object({
  status: z.enum(applicationStatuses).optional(),
  assignedManagerId: z.uuid().nullable().optional(),
});

export const jobUpdateSchema = z.object({
  status: z.enum(jobStatuses).optional(),
  assignedApplicantId: z.uuid().nullable().optional(),
  assignedManagerId: z.uuid().nullable().optional(),
});
