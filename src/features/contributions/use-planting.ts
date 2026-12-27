import { useRef, useState } from "react";
import type { Placement } from "@/features/persistence/contracts";
import type { Draft, Intent, Problem, Occupancy } from "./contracts";
import { loadGarden } from "./request";

export function usePlanting(
  invite: string | undefined,
  apply: (garden: Occupancy) => void,
) {
  const lock = useRef(false);
  const version = useRef(0);
  const [pending, busy] = useState(false);
  const [draft, save] = useState<Intent>();
  const [error, fail] = useState<Problem>();
  const [attempt, retry] = useState(0);
  const [stale, mark] = useState(false);
  function clear() {
    save(undefined);
    fail(undefined);
  }
  async function refresh() {
    if (!invite || lock.current) return;
    const generation = ++version.current;
    const result = await loadGarden(invite);
    if (version.current !== generation) return;
    mark("error" in result);
    if ("garden" in result) apply(result.garden);
  }
  async function submit(
    data: Draft & Placement & { layout: number },
    captcha: string,
  ) {
    if (!invite || lock.current) return;
    lock.current = true;
    version.current++;
    busy(true);
    const same =
      draft &&
      draft.area === data.area &&
      draft.spot === data.spot &&
      draft.species === data.species &&
      draft.message === data.message &&
      draft.sender === data.sender;
    try {
      const planting = same
        ? draft
        : { ...data, requestId: crypto.randomUUID() };
      save(planting);
      fail(undefined);
      const result = await loadGarden(invite, { planting, captcha });
      if ("error" in result) {
        fail(result.error);
        retry((n) => n + 1);
        return;
      }
      apply(result.garden);
      mark(false);
      return result;
    } finally {
      lock.current = false;
      busy(false);
    }
  }
  return { refresh, submit, clear, pending, draft, error, attempt, stale };
}
