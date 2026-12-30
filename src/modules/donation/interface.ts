import type { ObjectId } from "mongodb";
import type { BloodGroup, DONATION_STATUSES } from "../../config/constants.js";

export type DonationStatus = (typeof DONATION_STATUSES)[number];

export interface DonationDocument {
  _id?: ObjectId | string;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  address: string;
  district?: string;
  upazila?: string;
  fullAddress?: string;
  bloodGroup: BloodGroup;
  donationDate: string;
  donationTime: string;
  message: string;
  status: DonationStatus;
  donorId?: string | null;
  donorName?: string | null;
  donorEmail?: string | null;
  createdAt: Date;
  updatedAt: Date;
}
