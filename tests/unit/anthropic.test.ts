import { describe, expect, it } from "vitest";
import { parseConversationJson, parseResearchJson } from "@/lib/ai/anthropic";

describe("Anthropic conversation parsing", () => {
  it("shows assistant content instead of raw JSON when planPatch is partially invalid", () => {
    const result = parseConversationJson(
      JSON.stringify({
        content:
          "That is useful. Now let’s get specific about the when: what point in your day does this usually happen?",
        summary: "User wants to cut social app usage.",
        planPatch: {
          goalStatement: "Cut Instagram and TikTok screen time from six hours to three.",
          contextSnapshot: "Primary time sinks are Instagram and TikTok.",
          frictionAudit: [
            {
              app: "Instagram",
              currentWeeklyHours: 3
            }
          ]
        }
      })
    );

    expect(result.content).toContain("what point in your day");
    expect(result.content).not.toContain("\"planPatch\"");
    expect(result.planPatch?.goalStatement).toContain("Instagram");
    expect(result.planPatch?.frictionAudit).toBeUndefined();
  });

  it("extracts conversation JSON from fenced output", () => {
    const result = parseConversationJson(`\`\`\`json
{
  "content": "What is the first observable cue?",
  "summary": "Planning continued.",
  "planPatch": {
    "contextSnapshot": "The user is finding a cue."
  }
}
\`\`\``);

    expect(result.content).toBe("What is the first observable cue?");
    expect(result.planPatch?.contextSnapshot).toBe("The user is finding a cue.");
  });

  it("salvages reviewable plan patches that are missing nested ids and helper fields", () => {
    const result = parseConversationJson(
      JSON.stringify({
        content: "I've drafted an if-then and friction audit for you to confirm.",
        summary: "Planning continued.",
        planPatch: {
          ifThenStatements: [
            {
              cue: "after dinner",
              response: "I will put my phone on the charger in the kitchen"
            }
          ],
          frictionAudit: [
            {
              obstacle: "Phone stays within reach on the couch",
              mitigation: "Keep the charger in the kitchen instead"
            }
          ]
        }
      })
    );

    expect(result.planPatch?.ifThenStatements?.[0]?.id).toBeTruthy();
    expect(result.planPatch?.ifThenStatements?.[0]?.firstAction).toContain(
      "put my phone on the charger"
    );
    expect(result.planPatch?.frictionAudit?.[0]?.id).toBeTruthy();
  });
});

describe("Anthropic research parsing", () => {
  it("parses strict research JSON", () => {
    const result = parseResearchJson(
      JSON.stringify({
        summary: "Use visible cues and a small fallback.",
        sources: [
          {
            title: "Implementation intentions",
            url: "https://example.com",
            note: "Specific cue-response plans help follow-through."
          }
        ],
        followUpQuestions: ["What cue starts this?"]
      })
    );

    expect(result.summary).toContain("visible cues");
    expect(result.sources).toHaveLength(1);
    expect(result.followUpQuestions[0]).toBe("What cue starts this?");
  });

  it("extracts JSON from fenced provider output", () => {
    const result = parseResearchJson(`Here is the JSON:

\`\`\`json
{
  "summary": "Protect the cue and reduce setup friction.",
  "sources": [],
  "followUpQuestions": ["What gets in the way?"]
}
\`\`\``);

    expect(result.summary).toContain("reduce setup friction");
    expect(result.followUpQuestions).toEqual(["What gets in the way?"]);
  });

  it("falls back to prose as a usable research summary", () => {
    const result = parseResearchJson(
      "It looks like this goal depends on making the first action smaller and easier to notice."
    );

    expect(result.summary).toContain("first action smaller");
    expect(result.sources).toEqual([]);
    expect(result.followUpQuestions.length).toBeGreaterThan(0);
  });
});
