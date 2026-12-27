import { env } from "@/lib/env/runtime";
import { gardenRequest } from "@/features/contributions/http";
export function POST(request: Request) {
  return gardenRequest(request, env);
}
