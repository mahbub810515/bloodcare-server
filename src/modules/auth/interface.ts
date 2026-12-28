import type { BloodGroup } from "../../config/constants.js";
import type { UserDocument, UserRole, UserStatus } from "../user/interface.js";

export type { UserDocument, UserRole, UserStatus };

export interface AuthUser {
  _id: string;
  name: string;
  email: string;
  image?: string | null;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  role: UserRole;
  status: UserStatus;
  createdAt?: Date;
  updatedAt?: Date;
}
