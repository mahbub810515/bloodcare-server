import { ApiError } from "../../utils/ApiError.js";
import { getDb } from "../../config/database.js";
import type { UserDocument } from "../user/interface.js";
import type { AuthUser } from "./interface.js";

export function toAuthUser(doc: UserDocument & { _id: { toString(): string } }): AuthUser {
  return {
    _id: doc._id.toString(),
    name: doc.name,
    email: doc.email,
    image: doc.image ?? null,
    bloodGroup: doc.bloodGroup,
    district: doc.district,
    upazila: doc.upazila,
    role: doc.role ?? "donor",
    status: doc.status ?? "active",
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function getUserById(userId: string): Promise<UserDocument | null> {
  const { ObjectId } = await import("mongodb");
  const users = getDb().collection<UserDocument>("user");
  return users.findOne({ _id: new ObjectId(userId) });
}

export function assertUserActive(user: AuthUser): void {
  if (user.status === "blocked") {
    throw new ApiError(403, "Account is blocked");
  }
}
