import { after } from "next/server";
import { env } from "@/lib/env/runtime";
import { handle } from "@/features/ownership/http";
export function POST(request: Request) {
  return handle(request, env, (job) =>
    after(async () => {
      try {
        await job();
      } catch {
        /* Do not forward provider failures to framework logs. */
      }
    }),
  );
}
