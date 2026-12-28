import type { ObjectId } from "mongodb";

export type PaymentStatus = "pending" | "paid" | "failed" | "success";

export interface FundingDocument {
  _id?: ObjectId;
  userId: ObjectId;
  userName: string;
  userEmail: string;
  amount: number;
  transactionId: string;
  paymentStatus: PaymentStatus;
  createdAt: Date;
}
