import { type Filter, type Sort, type WithId } from "mongodb";
import Stripe from "stripe";
import { env } from "../../config/env.js";
import { getDb } from "../../config/database.js";
import { PAID_PAYMENT_STATUSES } from "../../config/constants.js";
import { ApiError } from "../../utils/ApiError.js";
import { isObjectId, parseObjectId } from "../../utils/objectId.js";
import { getPagination, getPaginationMeta } from "../../utils/pagination.js";
import type { AuthUser, UserRole } from "../auth/interface.js";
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
    id: doc._id.toString(),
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
  if (user.status === "blocked") {
    throw new ApiError(403, "Your account is blocked");
  }

  const stripe = getStripe();
  const clientUrl = env.CLIENT_URL.replace(/\/+$/, "");

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    client_reference_id: user._id,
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
    success_url: `${clientUrl}/funding/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${clientUrl}/funding/cancel`,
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

async function storePaidSession(
  session: Stripe.Checkout.Session,
  createdAt?: Date,
) {
  if (session.payment_status !== "paid") return null;

  const metadata = session.metadata ?? {};
  const rawUserId =
    metadata.userId ??
    (typeof session.client_reference_id === "string"
      ? session.client_reference_id
      : undefined);
  if (!rawUserId || !isObjectId(rawUserId)) return null;

  const amountTotal = session.amount_total ?? 0;
  if (amountTotal <= 0) return null;

  const userId = parseObjectId(rawUserId, "user id");
  const users = getDb().collection<UserDocument>("user");
  const user = await users.findOne({ _id: userId });

  const userName = user?.name ?? metadata.userName ?? "";
  const userEmail = user?.email ?? metadata.userEmail ?? "";
  if (!userName || !userEmail) return null;

  const transactionId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.id;

  const doc: FundingDocument = {
    userId,
    userName,
    userEmail,
    amount: Math.round(amountTotal) / 100,
    transactionId,
    paymentStatus: "paid",
    createdAt: createdAt ?? new Date(),
  };

  try {
    const result = await fundingsCollection().insertOne(doc);
    return {
      fundingId: result.insertedId.toString(),
      transactionId,
      duplicate: false,
    };
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: number }).code === 11000
    ) {
      return { fundingId: null, transactionId, duplicate: true };
    }
    throw error;
  }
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
  const stored = await storePaidSession(
    session,
    event.created ? new Date(event.created * 1000) : undefined,
  );
  if (!stored) {
    return { received: true, processed: false };
  }

  return {
    received: true,
    processed: !stored.duplicate,
    fundingId: stored.fundingId,
    transactionId: stored.transactionId,
    ...(stored.duplicate ? { duplicate: true } : {}),
  };
}

export async function confirmCheckoutSession(
  user: AuthUser,
  sessionId: string,
) {
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(sessionId);

  const ownerId =
    session.metadata?.userId ??
    (typeof session.client_reference_id === "string"
      ? session.client_reference_id
      : undefined);
  if (ownerId !== user._id) {
    throw new ApiError(403, "Forbidden");
  }

  if (session.payment_status === "paid") {
    await storePaidSession(session);
  }

  return {
    sessionId: session.id,
    paymentStatus: session.payment_status,
    amount: (session.amount_total ?? 0) / 100,
    paid: session.payment_status === "paid",
  };
}

function canViewAllFunding(role: UserRole) {
  return role === "admin" || role === "volunteer";
}

export async function getFundingHistory(options: {
  userId?: string;
  page: number;
  limit: number;
  sortBy?: "createdAt" | "amount";
  sortOrder?: "asc" | "desc";
}) {
  const collection = fundingsCollection();
  const filter: Filter<FundingDocument> = {};
  if (options.userId) {
    filter.userId = parseObjectId(options.userId, "user id");
  }

  const { page, limit, skip } = getPagination(options.page, options.limit);
  const sortBy = options.sortBy ?? "createdAt";
  const direction = options.sortOrder === "asc" ? 1 : -1;
  const sort: Sort =
    sortBy === "createdAt"
      ? { createdAt: direction, _id: direction }
      : { amount: direction };

  const [total, docs] = await Promise.all([
    collection.countDocuments(filter),
    collection.find(filter).sort(sort).skip(skip).limit(limit).toArray(),
  ]);

  return {
    fundings: docs.map(serializeFunding),
    meta: getPaginationMeta(total, page, limit),
  };
}

export async function getFundingHistoryForUser(
  user: AuthUser,
  options: {
    page: number;
    limit: number;
    sortBy?: "createdAt" | "amount";
    sortOrder?: "asc" | "desc";
  },
) {
  return getFundingHistory({
    userId: canViewAllFunding(user.role) ? undefined : user._id,
    ...options,
  });
}

export async function getMyFundingHistory(
  user: AuthUser,
  options: { page: number; limit: number },
) {
  return getFundingHistory({ userId: user._id, ...options });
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
