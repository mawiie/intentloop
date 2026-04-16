import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUserProfile } from "@/lib/auth";
import { getRepository } from "@/lib/data";
import { getGoalRecord, listGoalRecords } from "@/lib/services/goals";
import { WorkspaceShell } from "@/components/workspace-shell";
import { ChatPanel } from "@/components/chat/chat-panel";
import { PlanDocument } from "@/components/plans/plan-document";
import { VersionHistory } from "@/components/plans/version-history";
import { PromptTestCard } from "@/components/plans/prompt-test-card";
import { ResearchStatusCard } from "@/components/research-status-card";
import { AccountActions } from "@/components/account-actions";
import { GoalDangerZone } from "@/components/goal-danger-zone";
import { GoalDetailsCard } from "@/components/goal-details-card";
import { GoalMasthead } from "@/components/goal-masthead";
import { IfThenFocusCard } from "@/components/if-then-focus-card";

type PageProps = {
  params: Promise<{ goalId: string }>;
  searchParams: Promise<{ tab?: string }>;
};

const tabs = [
  { key: "ifthen", label: "If-then" },
  { key: "chat", label: "Chat" },
  { key: "plan", label: "Full plan" },
  { key: "reflect", label: "Reflect" },
  { key: "settings", label: "Settings" }
] as const;
type GoalTab = (typeof tabs)[number]["key"];

function normalizeTab(value: string | undefined): GoalTab {
  return tabs.some((tab) => tab.key === value) ? (value as GoalTab) : "ifthen";
}

export default async function GoalWorkspacePage({ params, searchParams }: PageProps) {
  const user = await requireUserProfile();
  const { goalId } = await params;
  const { tab: rawTab } = await searchParams;
  const activeTab = normalizeTab(rawTab);
  const [goals, record, repository] = await Promise.all([
    listGoalRecords(user.id),
    getGoalRecord(user.id, goalId),
    getRepository()
  ]);

  if (!record) {
    notFound();
  }

  if (!record.goal.active || record.goal.status === "archived") {
    redirect("/workspace");
  }

  const initialMessages = record.activeConversation
    ? await repository.listMessages(record.activeConversation.id)
    : [];
  const versions = record.plan ? await repository.listPlanVersions(record.plan.id) : [];

  return (
    <div className="page-shell">
      <WorkspaceShell user={user} goals={goals} activeGoalId={record.goal.id}>
        <div className="workspace-content">
          <GoalMasthead
            goalId={record.goal.id}
            identityAnchor={record.goal.identityAnchor || record.plan?.identityAnchor}
            status={record.goal.status}
            title={record.goal.title}
          />

          <nav className="app-tabs" aria-label="Goal sections">
            {tabs.map((tab) => (
              <Link
                key={tab.key}
                className={`app-tab ${activeTab === tab.key ? "active" : ""}`}
                href={
                  tab.key === "ifthen"
                    ? `/workspace/goals/${record.goal.id}`
                    : `/workspace/goals/${record.goal.id}?tab=${tab.key}`
                }
              >
                {tab.label}
              </Link>
            ))}
          </nav>

          {activeTab === "ifthen" ? (
            <IfThenFocusCard goalId={record.goal.id} plan={record.plan} />
          ) : null}

          {activeTab === "chat" ? (
            <div className="stack">
              {(record.goal.status === "research_pending" || !record.research) ? (
                <ResearchStatusCard goal={record.goal} research={record.research} />
              ) : null}
              <ChatPanel
                goalId={record.goal.id}
                goalStatus={record.goal.status}
                identityAnchor={record.goal.identityAnchor || record.plan?.identityAnchor}
                followUpQuestions={record.research?.followUpQuestions ?? []}
                initialMessages={initialMessages}
              />
            </div>
          ) : null}

          {activeTab === "plan" ? (
            <div className="stack">
              <PlanDocument goalId={record.goal.id} plan={record.plan} />
            </div>
          ) : null}

          {activeTab === "reflect" ? (
            <div className="section-block stack">
              <div>
                <h3 style={{ marginTop: 0 }}>Reflection</h3>
                <p className="muted">
                  Pattern views come after the execution loop. For now, use revision chat when something in the plan feels worth adjusting.
                </p>
              </div>
              <div className="notice">
                Plans evolve. Want to adjust anything? Switch to Chat for a revision pass.
              </div>
            </div>
          ) : null}

          {activeTab === "settings" ? (
            <div className="stack">
              <GoalDetailsCard goalId={record.goal.id} title={record.goal.title} />
              <PromptTestCard
                goalId={record.goal.id}
                defaultRecipient={record.plan?.promptDesign?.testRecipient}
                defaultContent={record.plan?.promptDesign?.contentTemplate}
              />
              <VersionHistory versions={versions} />
              <GoalDangerZone goalId={record.goal.id} title={record.goal.title} />
              <AccountActions />
            </div>
          ) : null}
        </div>
      </WorkspaceShell>
    </div>
  );
}
