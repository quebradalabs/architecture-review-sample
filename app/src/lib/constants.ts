export const PHASES = [
  "Brief",
  "Concept design",
  "Developed design",
  "Technical design",
  "Construction documents",
  "On site",
  "Handover",
] as const;

export const PROJECT_STATUS = {
  ACTIVE: "Active",
  ON_HOLD: "On hold",
  COMPLETED: "Completed",
} as const;
export type ProjectStatus = keyof typeof PROJECT_STATUS;

export const PROPOSAL_STATUS = {
  PENDING: "Awaiting decision",
  APPROVED: "Approved",
  CHANGES_REQUESTED: "Changes requested",
} as const;
export type ProposalStatus = keyof typeof PROPOSAL_STATUS;

export const FILE_CATEGORIES = ["Drawing", "Document", "Specification", "Image"] as const;

export const COVER_STYLES = 6;
