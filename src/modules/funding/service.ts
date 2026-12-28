import { ObjectId, type Filter, type WithId } from "mongodb";
import Stripe from "stripe";
import { env } from "../../config/env.js";
import { getDb } from "../../config/database.js";
import { PAID_PAYMENT_STATUSES } from "../../config/constants.js";
import { ApiError } from "../../utils/ApiError.js";
import { isObjectId, parseObjectId } from "../../utils/objectId.js";
import { getPagination, getPaginationMeta } from "../../utils/pagination.js";
import type { AuthUser } from "../auth/interface.js";
import type { UserDocument } from "../user/interface.js";
import type { FundingDocument } from "./interface.js";

let stripeClient: Stripe | null = null;

function fundingsCollection() {
  return getDb().collection<FundingDocument>("funding");
}

function getStripe(): Stripe {
  if (!env.STRIPE_SECRET_KEY) {
    throw new ApiError(503, "Payment provider is not configured");
  }
  if (!stripeClient) {
    stripeClient = new Stripe(env.STRIPE_SECRET_KEY);
  }
  return stripeClient;
}

function serializeFunding(doc: WithId<FundingDocument>) {
  return {
    _id: doc._id.toString(),
    userId: doc.userId.toString(),
    userName: doc.userName,
    userEmail: doc.userEmail,
    amount: doc.amount,
    transactionId: doc.transactionId,
    paymentStatus: doc.paymentStatus,
    createdAt: doc.createdAt,
  };
}

export async function createCheckoutSession(user: AuthUser, amount: number) {
  const stripe = getStripe();
  const clientUrl = env.CLIENT_URL.replace(/\/+$/, "");

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: Math.round(amount * 100),
          product_data: {
            name: "BloodCare Funding",
          },
        },
      },
    ],
    metadata: {
      userId: user._id,
      userName: user.name,
      userEmail: user.email,
    },
    success_url: `${clientUrl}/funding?success=true&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${clientUrl}/funding?canceled=true`,
  });

  if (!session.url) {
    throw new ApiError(500, "Failed to create checkout session");
  }

  return {
    sessionId: session.id,
    url: session.url,
    amount,
  };
}

export async function handleStripeWebhook(
  rawBody: Buffer | string,
  signature: string | undefined,
) {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    throw new ApiError(503, "Payment webhook is not configured");
  }
  if (!signature) {
    throw new ApiError(400, "Missing Stripe signature");
  }

  const stripe = getStripe();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      env.STRIPE_WEBHOOK_SECRET,
    );
  } catch {
    throw new ApiError(400, "Invalid Stripe webhook signature");
  }

  const handledEvents = [
    "checkout.session.completed",
    "checkout.session.async_payment_succeeded",
  ];
  if (!handledEvents.includes(event.type)) {
    return { received: true, processed: false };
  }

  const session = event.data.object as Stripe.Checkout.Session;
  if (session.payment_status !== "paid") {
    return { received: true, processed: false };
  }

  const metadata = session.metadata ?? {};
  const rawUserId = metadata.userId;
  if (!rawUserId || !isObjectId(rawUserId)) {
    return { received: true, processed: false };
  }

  const amountTotal = session.amount_total ?? 0;
  if (amountTotal <= 0) {
    return { received: true, processed: false };
  }

  const userId = parseObjectId(rawUserId, "user id");
  const users = getDb().collection<UserDocument>("user");
  const user = await users.findOne({ _id: userId });

  const userName = user?.name ?? metadata.userName ?? "";
  const userEmail = user?.email ?? metadata.userEmail ?? "";
  if (!userName || !userEmail) {
    return { received: true, processed: false };
  }

  const transactionId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.id;

  const doc: FundingDocument = {
    userId,
    userName,
    userEmail,
    amount: amountTotal / 100,
    transactionId,
    paymentStatus: "paid",
    createdAt: event.created ? new Date(event.created * 1000) : new Date(),
  };

  try {
    const result = await fundingsCollection().insertOne(doc);
    return {
      received: true,
      processed: true,
      fundingId: result.insertedId.toString(),
      transactionId,
    };
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: number }).code === 11000
    ) {
      return { received: true, processed: false, duplicate: true };
    }
    throw error;
  }
}

export async function getFundingHistory(options: {
  userId?: string;
  page: number;
  limit: number;
}) {
  const collection = fundingsCollection();
  const filter: Filter<FundingDocument> = {};
  if (options.userId) {
    filter.userId = parseObjectId(options.userId, "user id");
  }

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
    fundings: docs.map(serializeFunding),
    meta: getPaginationMeta(total, page, limit),
  };
}

export async function getTotalFunding() {
  const result = await fundingsCollection()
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
    .toArray();

  return {
    totalFunding: result[0]?.total ?? 0,
    successfulTransactions: result[0]?.count ?? 0,
  };
}

export async function getMyFundingHistory(
  user: AuthUser,
  options: { page: number; limit: number },
) {
  return getFundingHistory({ userId: user._id, ...options });
}
