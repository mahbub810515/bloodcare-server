export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const USER_ROLES = ["donor", "volunteer", "admin"] as const;
export const USER_STATUSES = ["active", "blocked"] as const;
export const DONATION_STATUSES = [
  "pending",
  "inprogress",
  "done",
  "canceled",
] as const;
export const PAID_PAYMENT_STATUSES = ["paid", "success", "succeeded"];
