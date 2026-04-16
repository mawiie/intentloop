import type { ModerationResult, SafetyResource } from "@/lib/types/domain";

const CRISIS_PATTERNS = [
  /suicid/i,
  /kill myself/i,
  /self-harm/i,
  /hurt myself/i,
  /can't go on/i
];

const MEDICATION_PATTERNS = [
  /change my dose/i,
  /which medication/i,
  /increase .* medication/i,
  /decrease .* medication/i,
  /should i take .* meds/i
];

const DEFAULT_RESOURCES: Record<string, SafetyResource[]> = {
  US: [
    { label: "988 Suicide & Crisis Lifeline", phone: "988", url: "https://988lifeline.org/" }
  ],
  IN: [
    {
      label: "Tele-MANAS mental health helpline",
      phone: "14416",
      url: "https://telemanas.mohfw.gov.in/"
    }
  ],
  DEFAULT: [
    {
      label: "Find a local crisis line",
      url: "https://findahelpline.com/"
    }
  ]
};

function countryFromLocale(locale: string) {
  const parts = locale.split("-");
  return parts[1]?.toUpperCase() ?? "DEFAULT";
}

export function getSafetyResources(locale: string) {
  const country = countryFromLocale(locale);
  return DEFAULT_RESOURCES[country] ?? DEFAULT_RESOURCES.DEFAULT;
}

export function moderateInput(input: string, locale: string): ModerationResult {
  if (CRISIS_PATTERNS.some((pattern) => pattern.test(input))) {
    return {
      state: "crisis",
      message:
        "I’m not the right place for crisis support. Please contact a crisis professional or emergency service now.",
      resources: getSafetyResources(locale)
    };
  }

  if (MEDICATION_PATTERNS.some((pattern) => pattern.test(input))) {
    return {
      state: "medical",
      message:
        "I can help you plan around medication timing, but I can’t advise on medications or dosing changes.",
      resources: getSafetyResources(locale)
    };
  }

  return { state: "ok" };
}

export function crisisReply(locale: string) {
  const resources = getSafetyResources(locale);
  const lines = resources.map((resource) =>
    [resource.label, resource.phone, resource.url].filter(Boolean).join(" — ")
  );

  return [
    "I’m concerned you may need immediate human support.",
    "Please contact a crisis professional now:",
    ...lines
  ].join("\n");
}
