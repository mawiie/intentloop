import { GOAL_STATUS_LABELS } from "@/lib/constants";
import type { GoalStatus } from "@/lib/types/domain";

export function StatusPill({ status }: { status: GoalStatus }) {
  return <span className="status-pill">{GOAL_STATUS_LABELS[status]}</span>;
}
