import type { Filter, Sort, WithId } from "mongodb";
import { getDb } from "../../config/database.js";
import { ApiError } from "../../utils/ApiError.js";
import { parseObjectId } from "../../utils/objectId.js";
import { getPagination, getPaginationMeta } from "../../utils/pagination.js";
import type { AuthUser } from "../auth/interface.js";
import type { DonationDocument, DonationStatus } from "./interface.js";

function donationsCollection() {
  return getDb().collection<DonationDocument>("donationRequests");
}

async function findDonationById(id: string) {
  const objectId = parseObjectId(id);
  return donationsCollection().findOne({
    $or: [{ _id: objectId }, { _id: id }],
  } as Filter<DonationDocument>);
}

const STATUS_TRANSITIONS: Record<DonationStatus, DonationStatus[]> = {
  pending: ["inprogress", "canceled"],
  inprogress: ["done", "canceled"],
  done: [],
  canceled: [],
};

export function serializeDonation(
  doc: WithId<DonationDocument>,
  includeDonor = true,
  includeRequester = true,
) {
  const base = {
    id: doc._id.toString(),
    _id: doc._id.toString(),
    recipientName: doc.recipientName,
    recipientDistrict:
      doc.recipientDistrict ?? doc.district ?? "",
    recipientUpazila:
      doc.recipientUpazila ?? doc.upazila ?? "",
    hospitalName: doc.hospitalName,
    address: doc.address ?? doc.fullAddress ?? "",
    bloodGroup: doc.bloodGroup,
    donationDate: doc.donationDate,
    donationTime: doc.donationTime,
    message: doc.message ?? "",
    status: doc.status,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };

  const withRequester = includeRequester
    ? {
        ...base,
        requesterId: doc.requesterId,
        requesterName: doc.requesterName,
        requesterEmail: doc.requesterEmail,
      }
    : base;

  if (!includeDonor) return withRequester;

  return {
    ...withRequester,
    donorId: doc.donorId ?? null,
    donorName: doc.donorName ?? null,
    donorEmail: doc.donorEmail ?? null,
  };
}

export async function createDonation(
  user: AuthUser,
  input: {
    recipientName: string;
    recipientDistrict: string;
    recipientUpazila: string;
    hospitalName: string;
    address: string;
    bloodGroup: DonationDocument["bloodGroup"];
    donationDate: string;
    donationTime: string;
    message: string;
  },
) {
  if (user.status === "blocked") {
    throw new ApiError(403, "Your account is blocked");
  }
  const now = new Date();
  const doc: DonationDocument = {
    requesterId: user._id,
    requesterName: user.name,
    requesterEmail: user.email,
    recipientName: input.recipientName,
    recipientDistrict: input.recipientDistrict,
    recipientUpazila: input.recipientUpazila,
    hospitalName: input.hospitalName,
    address: input.address,
    bloodGroup: input.bloodGroup,
    donationDate: input.donationDate,
    donationTime: input.donationTime,
    message: input.message,
    status: "pending",
    donorId: null,
    donorName: null,
    donorEmail: null,
    createdAt: now,
    updatedAt: now,
  };

  const result = await donationsCollection().insertOne(doc);
  return serializeDonation({ ...doc, _id: result.insertedId });
}

export async function listDonations(
  options: {
    status?: DonationStatus;
    page: number;
    limit: number;
    sortBy: "createdAt" | "updatedAt" | "donationDate";
    sortOrder: "asc" | "desc";
  },
  user?: AuthUser,
) {
  const collection = donationsCollection();
  const canSeeAll = user?.role === "admin" || user?.role === "volunteer";

  const filter: Filter<DonationDocument> = {};
  if (canSeeAll) {
    if (options.status) filter.status = options.status;
  } else {
    filter.status = "pending";
  }

  const { page, limit, skip } = getPagination(options.page, options.limit);
  const sort: Sort = canSeeAll
    ? { [options.sortBy]: options.sortOrder === "asc" ? 1 : -1 }
    : { createdAt: -1 };

  const [total, docs] = await Promise.all([
    collection.countDocuments(filter),
    collection.find(filter).sort(sort).skip(skip).limit(limit).toArray(),
  ]);

  return {
    donations: docs.map((doc) =>
      serializeDonation(
        doc,
        doc.status === "inprogress" || doc.status === "done",
        Boolean(user),
      ),
    ),
    meta: getPaginationMeta(total, page, limit),
  };
}

export async function listMyDonations(
  user: AuthUser,
  options: { status?: DonationStatus; page: number; limit: number },
) {
  const collection = donationsCollection();
  const filter: Filter<DonationDocument> = {
    requesterId: user._id,
  };
  if (options.status) filter.status = options.status;

  const { page, limit, skip } = getPagination(options.page, options.limit);
  const [total, docs] = await Promise.all([
    collection.countDocuments(filter),
    collection
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
  ]);

  return {
    donations: docs.map((doc) => serializeDonation(doc)),
    meta: getPaginationMeta(total, page, limit),
  };
}

export async function getDonationById(id: string, user: AuthUser) {
  const donation = await findDonationById(id);
  if (!donation) throw new ApiError(404, "Donation request not found");

  const isOwner = donation.requesterId === user._id;
  const isAssignedDonor = donation.donorId === user._id;
  const isStaff = user.role === "admin" || user.role === "volunteer";
  if (!isOwner && !isAssignedDonor && !isStaff && donation.status !== "pending") {
    throw new ApiError(403, "Forbidden");
  }

  return serializeDonation(donation);
}

function assertOwnerOrAdmin(doc: WithId<DonationDocument>, user: AuthUser) {
  const isOwner = doc.requesterId === user._id;
  if (!isOwner && user.role !== "admin") {
    throw new ApiError(403, "Forbidden");
  }
}

export async function updateDonation(
  id: string,
  user: AuthUser,
  input: Partial<{
    recipientName: string;
    recipientDistrict: string;
    recipientUpazila: string;
    hospitalName: string;
    address: string;
    bloodGroup: DonationDocument["bloodGroup"];
    donationDate: string;
    donationTime: string;
    message: string;
  }>,
) {
  const collection = donationsCollection();
  const existing = await findDonationById(id);
  if (!existing) throw new ApiError(404, "Donation request not found");
  assertOwnerOrAdmin(existing, user);

  const updateFields: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) updateFields[key] = value;
  }
  if (Object.keys(updateFields).length === 0) {
    throw new ApiError(400, "At least one field is required to update");
  }

  const updated = await collection.findOneAndUpdate(
    { _id: existing._id },
    { $set: { ...updateFields, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!updated) throw new ApiError(404, "Donation request not found");
  return serializeDonation(updated);
}

export async function deleteDonation(id: string, user: AuthUser) {
  const collection = donationsCollection();
  const existing = await findDonationById(id);
  if (!existing) throw new ApiError(404, "Donation request not found");
  assertOwnerOrAdmin(existing, user);

  await collection.deleteOne({ _id: existing._id });
  return { deletedId: existing._id.toString() };
}

export async function acceptDonation(id: string, user: AuthUser) {
  if (user.status === "blocked") {
    throw new ApiError(403, "Your account is blocked");
  }
  if (user.role !== "donor") {
    throw new ApiError(403, "Only donors can accept donation requests");
  }

  const collection = donationsCollection();
  const existing = await findDonationById(id);
  if (!existing) throw new ApiError(404, "Donation request not found");
  if (existing.requesterId === user._id) {
    throw new ApiError(400, "You cannot accept your own donation request");
  }
  if (existing.status !== "pending") {
    throw new ApiError(400, "Donation request is no longer pending");
  }

  const updated = await collection.findOneAndUpdate(
    {
      _id: existing._id,
      status: "pending",
      donorId: null,
      requesterId: { $ne: user._id },
    },
    {
      $set: {
        status: "inprogress",
        donorId: user._id,
        donorName: user.name,
        donorEmail: user.email,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );

  if (!updated) {
    throw new ApiError(400, "Donation request has already been accepted");
  }
  return serializeDonation(updated);
}

export async function updateDonationStatus(
  id: string,
  user: AuthUser,
  targetStatus: DonationStatus,
) {
  const collection = donationsCollection();
  const existing = await findDonationById(id);
  if (!existing) throw new ApiError(404, "Donation request not found");

  const currentStatus = existing.status;
  const allowedTargets = STATUS_TRANSITIONS[currentStatus];
  if (!allowedTargets.includes(targetStatus)) {
    throw new ApiError(
      400,
      `Invalid status transition from ${currentStatus} to ${targetStatus}`,
    );
  }

  if (user.role === "admin" || user.role === "volunteer") {
    // Admin and volunteer can update status for any valid transition.
  } else if (user.role === "donor") {
    const isOwner = existing.requesterId === user._id;
    const isAssignedDonor = existing.donorId === user._id;

    if (currentStatus === "pending") {
      if (!(isOwner && targetStatus === "canceled")) {
        throw new ApiError(403, "Forbidden");
      }
    } else if (currentStatus === "inprogress") {
      const canComplete =
        (isOwner || isAssignedDonor) &&
        (targetStatus === "done" || targetStatus === "canceled");
      if (!canComplete) {
        throw new ApiError(403, "Forbidden");
      }
    } else {
      throw new ApiError(403, "Forbidden");
    }
  } else {
    throw new ApiError(403, "Forbidden");
  }

  const updated = await collection.findOneAndUpdate(
    { _id: existing._id, status: currentStatus },
    { $set: { status: targetStatus, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!updated) {
    throw new ApiError(400, "Donation status was changed by another request");
  }
  return serializeDonation(updated);
}
