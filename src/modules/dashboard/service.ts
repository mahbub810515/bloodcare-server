import { getDb } from "../../config/database.js";
import { PAID_PAYMENT_STATUSES } from "../../config/constants.js";
import { parseObjectId } from "../../utils/objectId.js";
import type { DonationDocument, DonationStatus } from "../donation/interface.js";
import { serializeDonation } from "../donation/service.js";
import type { FundingDocument } from "../funding/interface.js";
import type { DashboardStats } from "./interface.js";

export async function getAdminStats(): Promise<DashboardStats> {
  const db = getDb();
  const users = db.collection("user");
  const donations = db.collection<DonationDocument>("donationRequests");
  const fundings = db.collection<FundingDocument>("funding");

  const [totalDonors, fundingResult, statusResult] = await Promise.all([
    users.countDocuments({ role: "donor" }),
    fundings
      .aggregate<{ total: number; count: number }>([
        {
          $match: {
            paymentStatus: { $in: [...PAID_PAYMENT_STATUSES] },
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
      ])
      .toArray(),
    donations
      .aggregate<{ _id: DonationStatus; count: number }>([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ])
      .toArray(),
  ]);

  const statusCounts: Record<DonationStatus, number> = {
    pending: 0,
    inprogress: 0,
    done: 0,
    canceled: 0,
  };
  let totalDonationRequests = 0;
  for (const row of statusResult) {
    if (row._id in statusCounts) {
      statusCounts[row._id] = row.count;
    }
    totalDonationRequests += row.count;
  }

  return {
    totalDonors,
    totalFunding: fundingResult[0]?.total ?? 0,
    totalFundingTransactions: fundingResult[0]?.count ?? 0,
    totalDonationRequests,
    pendingRequests: statusCounts.pending,
    inprogressRequests: statusCounts.inprogress,
    completedRequests: statusCounts.done,
    canceledRequests: statusCounts.canceled,
  };
}

export async function getDonorStats(userId: string) {
  const db = getDb();
  const donations = db.collection<DonationDocument>("donationRequests");
  const fundings = db.collection<FundingDocument>("funding");
  const userObjectId = parseObjectId(userId, "user id");

  const [requestStatusResult, totalDonationsMade, fundingResult] =
    await Promise.all([
      donations
        .aggregate<{ _id: DonationStatus; count: number }>([
          { $match: { requesterId: userId } },
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ])
        .toArray(),
      donations.countDocuments({
        donorId: userId,
        status: "done",
      }),
      fundings
        .aggregate<{ total: number }>([
          {
            $match: {
              userId: userObjectId,
              paymentStatus: { $in: [...PAID_PAYMENT_STATUSES] },
            },
          },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ])
        .toArray(),
    ]);

  const statusCounts: Record<DonationStatus, number> = {
    pending: 0,
    inprogress: 0,
    done: 0,
    canceled: 0,
  };
  let totalRequests = 0;
  for (const row of requestStatusResult) {
    if (row._id in statusCounts) {
      statusCounts[row._id] = row.count;
    }
    totalRequests += row.count;
  }

  return {
    totalRequests,
    pendingRequests: statusCounts.pending,
    inprogressRequests: statusCounts.inprogress,
    completedRequests: statusCounts.done,
    canceledRequests: statusCounts.canceled,
    totalDonationsMade,
    totalFunded: fundingResult[0]?.total ?? 0,
  };
}

export async function getRecentDonations(userId: string) {
  const donations = getDb().collection<DonationDocument>("donationRequests");
  const docs = await donations
    .find({ requesterId: userId })
    .sort({ createdAt: -1 })
    .limit(3)
    .toArray();
  return docs.map((doc) => serializeDonation(doc));
}
