import { housingResources } from "../../lib/housing-resources";

const topics = ["rent", "shelter", "affordable"] as const;
type EntryTopic = (typeof topics)[number];

export function pilotEntryContext(state?: unknown, topic?: unknown) {
  return {
    state: typeof state === "string" && housingResources.some((item) => item.code === state) ? state : undefined,
    topic: typeof topic === "string" && topics.includes(topic as EntryTopic) ? topic as EntryTopic : undefined,
  };
}

export function pilotContextUrl(path: "/pilot" | "/pilot/sign-up" | "/pilot/account", state?: unknown, topic?: unknown) {
  const context = pilotEntryContext(state, topic);
  const params = new URLSearchParams();
  if (context.state) params.set("state", context.state);
  if (context.topic) params.set("topic", context.topic);
  return path + (params.size ? `?${params}` : "");
}
