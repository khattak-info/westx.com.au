export const suburbs = [
  "Parramatta",
  "Blacktown",
  "Penrith",
  "Mount Druitt",
  "Liverpool",
  "Fairfield",
  "Bankstown",
  "Merrylands",
  "Rooty Hill",
  "Hebersham",
  "St Marys",
  "Auburn",
] as const;

export const trades = [
  "Electrical",
  "Plumbing",
  "HVAC",
  "Commercial Cleaning",
  "Grounds & Landscaping",
  "Handyman",
  "Building Maintenance",
  "Security",
] as const;

export const applicationStatuses = ["applied", "processing", "approved"] as const;

export const jobStatuses = [
  "open",
  "assigned",
  "in_progress",
  "completed",
  "cancelled",
] as const;

export type UserRole = "applicant" | "manager" | "business_developer" | "admin";
export type ApplicationStatus = (typeof applicationStatuses)[number];
export type JobStatus = (typeof jobStatuses)[number];
