import type { ObjectId } from "mongodb";
import type { BloodGroup, DONATION_STATUSES } from "../../config/constants.js";

export type DonationStatus = (typeof DONATION_STATUSES)[number];

export interface DonationDocument {
  _id?: ObjectId;
  requesterId: ObjectId;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: BloodGroup;
  donationDate: Date;
  donationTime: string;
  requestMessage?: string;
  status: DonationStatus;
  donorId?: ObjectId | null;
  donorName?: string | null;
  donorEmail?: string | null;
  createdAt: Date;
  updatedAt: Date;
}
