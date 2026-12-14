
import { z } from "zod";

export const createTeamSchema = z.object({
  name: z.string().trim().min(1, "Team name is required"),
  shortName: z.string().trim().min(1, "Short name is required"),
  country: z.string().trim().optional(),
});

export const updateTeamSchema = createTeamSchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required"
  );
