import type { ObjectId } from "mongodb";
import type { BloodGroup, USER_ROLES, USER_STATUSES } from "../../config/constants.js";

export type UserRole = (typeof USER_ROLES)[number];
export type UserStatus = (typeof USER_STATUSES)[number];

export interface UserDocument {
  _id?: ObjectId;
  name: string;
  email: string;
  image?: string | null;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  role: UserRole;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserPublicProfile {
  _id: string;
  name: string;
  email?: string;
  image?: string | null;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  role?: UserRole;
  status?: UserStatus;
  createdAt?: Date;
  updatedAt?: Date;
}
