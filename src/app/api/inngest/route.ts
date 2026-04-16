import { serve } from "inngest/next";
import { inngest } from "@/lib/inngest/client";
import { researchGoalFunction } from "@/lib/inngest/functions";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [researchGoalFunction]
});
