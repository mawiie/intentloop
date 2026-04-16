import type { GoalStatus } from "@/lib/types/domain";

type GoalLifecycleBarProps = {
  status: GoalStatus;
};

const lifecycleStages: Array<{
  key: GoalStatus;
  label: string;
  description: string;
}> = [
  {
    key: "draft_onboarding",
    label: "Onboarding",
    description: "Goal shape"
  },
  {
    key: "research_pending",
    label: "Research",
    description: "Context ready"
  },
  {
    key: "plan_building",
    label: "Plan draft",
    description: "If-then artifact"
  },
  {
    key: "planned",
    label: "Active plan",
    description: "Revise as needed"
  }
];

function stageState(stage: GoalStatus, status: GoalStatus) {
  const stageIndex = lifecycleStages.findIndex((item) => item.key === stage);
  const currentIndex = lifecycleStages.findIndex((item) => item.key === status);

  if (currentIndex === -1) {
    return "upcoming";
  }

  if (stageIndex < currentIndex) {
    return "done";
  }

  if (stageIndex === currentIndex) {
    return "active";
  }

  return "upcoming";
}

export function GoalLifecycleBar({ status }: GoalLifecycleBarProps) {
  return (
    <ol className="goal-lifecycle-bar" aria-label="Goal lifecycle">
      {lifecycleStages.map((stage, index) => (
        <li
          key={stage.key}
          className={`lifecycle-step ${stageState(stage.key, status)}`}
        >
          <span className="lifecycle-marker">{index + 1}</span>
          <span>
            <strong>{stage.label}</strong>
            <small>{stage.description}</small>
          </span>
        </li>
      ))}
    </ol>
  );
}
