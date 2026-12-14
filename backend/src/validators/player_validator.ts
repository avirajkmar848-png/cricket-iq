
import { z } from "zod";

export const createPlayerSchema = z.object({
  name: z.string().trim().min(1, "Player name is required"),
  country: z.string().trim().optional(),
  battingStyle: z.string().trim().optional(),
  bowlingStyle: z.string().trim().optional(),
  role: z.enum([
    "Batter",
    "Bowler",
    "All-rounder",
    "Wicketkeeper",
  ]).optional(),
});

export const updatePlayerSchema = createPlayerSchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required"
  );
