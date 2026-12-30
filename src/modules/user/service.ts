import type { Filter, WithId } from "mongodb";
import { getDb } from "../../config/database.js";
import { ApiError } from "../../utils/ApiError.js";
import { parseObjectId } from "../../utils/objectId.js";
import { getPagination, getPaginationMeta } from "../../utils/pagination.js";
import type { UserDocument, UserRole, UserStatus } from "./interface.js";

function usersCollection() {
  return getDb().collection<UserDocument>("user");
}

export function sanitizeUser(doc: WithId<UserDocument>) {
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

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function registerUser(input: {
  name: string;
  email: string;
  image?: string | null;
  bloodGroup: UserDocument["bloodGroup"];
  district: string;
  upazila: string;
}) {
  const collection = usersCollection();
  const existing = await collection.findOne({ email: input.email });
  if (existing) {
    throw new ApiError(409, "Email is already registered");
  }

  const now = new Date();
  const doc: UserDocument = {
    name: input.name,
    email: input.email,
    image: input.image ?? null,
    bloodGroup: input.bloodGroup,
    district: input.district,
    upazila: input.upazila,
    role: "donor",
    status: "active",
    createdAt: now,
    updatedAt: now,
  };

  const result = await collection.insertOne(doc);
  return sanitizeUser({ ...doc, _id: result.insertedId });
}

export async function getMe(userId: string) {
  const collection = usersCollection();
  const user = await collection.findOne({ _id: parseObjectId(userId, "user id") });
  if (!user) throw new ApiError(404, "User not found");
  return sanitizeUser(user);
}

export async function updateProfile(
  userId: string,
  input: Partial<{
    name: string;
    image: string | null;
    bloodGroup: UserDocument["bloodGroup"];
    district: string;
    upazila: string;
  }>,
) {
  const updateFields: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) updateFields[key] = value;
  }
  if (Object.keys(updateFields).length === 0) {
    throw new ApiError(400, "At least one profile field is required");
  }

  const collection = usersCollection();
  const updated = await collection.findOneAndUpdate(
    { _id: parseObjectId(userId, "user id") },
    { $set: { ...updateFields, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!updated) throw new ApiError(404, "User not found");
  return sanitizeUser(updated);
}

export async function listUsers(options: {
  status?: UserStatus;
  page: number;
  limit: number;
}) {
  const collection = usersCollection();
  const filter: Filter<UserDocument> = {};
  if (options.status === "active") {
    filter.$or = [{ status: "active" }, { status: { $exists: false } }];
  } else if (options.status) {
    filter.status = options.status;
  }

  const { page, limit, skip } = getPagination(options.page, options.limit);
  const [total, users] = await Promise.all([
    collection.countDocuments(filter),
    collection
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
  ]);

  return {
    users: users.map(sanitizeUser),
    meta: getPaginationMeta(total, page, limit),
  };
}

export async function getUserById(userId: string) {
  const collection = usersCollection();
  const user = await collection.findOne({ _id: parseObjectId(userId) });
  if (!user) throw new ApiError(404, "User not found");
  return sanitizeUser(user);
}

export async function updateUserStatus(
  actorId: string,
  userId: string,
  status: UserStatus,
) {
  if (actorId === userId) {
    throw new ApiError(403, "You cannot change your own account status");
  }
  const collection = usersCollection();
  const updated = await collection.findOneAndUpdate(
    { _id: parseObjectId(userId) },
    { $set: { status, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!updated) throw new ApiError(404, "User not found");
  return sanitizeUser(updated);
}

export async function updateUserRole(
  actorId: string,
  userId: string,
  role: UserRole,
) {
  if (actorId === userId) {
    throw new ApiError(403, "You cannot change your own role");
  }
  const collection = usersCollection();
  const targetId = parseObjectId(userId);
  const existing = await collection.findOne({ _id: targetId });
  if (!existing) throw new ApiError(404, "User not found");

  const currentRole = existing.role ?? "donor";
  if (role !== currentRole) {
    const allowed =
      (currentRole === "donor" &&
        (role === "volunteer" || role === "admin")) ||
      (currentRole === "volunteer" && role === "admin");
    if (!allowed) {
      throw new ApiError(403, "This role change is not allowed");
    }
  }

  const updated = await collection.findOneAndUpdate(
    { _id: targetId },
    { $set: { role, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!updated) throw new ApiError(404, "User not found");
  return sanitizeUser(updated);
}

export async function searchDonors(options: {
  bloodGroup?: UserDocument["bloodGroup"];
  district?: string;
  upazila?: string;
  page: number;
  limit: number;
}) {
  const collection = usersCollection();
  const filter: Filter<UserDocument> = {
    role: "donor",
    $or: [{ status: "active" }, { status: { $exists: false } }],
  };

  if (options.bloodGroup) filter.bloodGroup = options.bloodGroup;
  if (options.district) {
    filter.district = {
      $regex: `^${escapeRegex(options.district)}$`,
      $options: "i",
    };
  }
  if (options.upazila) {
    filter.upazila = {
      $regex: `^${escapeRegex(options.upazila)}$`,
      $options: "i",
    };
  }

  const { page, limit, skip } = getPagination(options.page, options.limit);
  const [total, donors] = await Promise.all([
    collection.countDocuments(filter),
    collection
      .find(filter, {
        projection: {
          name: 1,
          image: 1,
          bloodGroup: 1,
          district: 1,
          upazila: 1,
          createdAt: 1,
        },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
  ]);

  return {
    donors: donors.map((donor) => ({
      _id: donor._id.toString(),
      name: donor.name,
      image: donor.image ?? null,
      bloodGroup: donor.bloodGroup,
      district: donor.district,
      upazila: donor.upazila,
      createdAt: donor.createdAt,
    })),
    meta: getPaginationMeta(total, page, limit),
  };
}
