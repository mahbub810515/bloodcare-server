import { createRemoteJWKSet, decodeProtectedHeader, jwtVerify } from "jose";
import { env } from "../../config/env.js";
import { getDb } from "../../config/database.js";
import { ApiError } from "../../utils/ApiError.js";
import { isObjectId, toObjectIdString } from "../../utils/objectId.js";
import type { UserDocument } from "../user/interface.js";
import type { AuthUser } from "./interface.js";
import { toAuthUser } from "./helpers.js";

let remoteJwks: ReturnType<typeof createRemoteJWKSet> | null = null;

function getRemoteJwks() {
  if (!env.BETTER_AUTH_BASE_URL) return null;
  if (!remoteJwks) {
    const base = env.BETTER_AUTH_BASE_URL.replace(/\/+$/, "");
    remoteJwks = createRemoteJWKSet(new URL(`${base}/api/auth/jwks`));
  }
  return remoteJwks;
}

async function verifyJwtPayload(token: string) {
  let header: ReturnType<typeof decodeProtectedHeader>;
  try {
    header = decodeProtectedHeader(token);
  } catch {
    throw new ApiError(401, "Invalid or malformed token");
  }

  const alg = header.alg ?? "";
  try {
    if (alg.startsWith("HS")) {
      const primarySecret = new TextEncoder().encode(env.JWT_SECRET);
      try {
        const { payload } = await jwtVerify(token, primarySecret);
        return payload;
      } catch (primaryError) {
        if (
          env.BETTER_AUTH_SECRET &&
          env.BETTER_AUTH_SECRET !== env.JWT_SECRET
        ) {
          const betterAuthSecret = new TextEncoder().encode(
            env.BETTER_AUTH_SECRET,
          );
          const { payload } = await jwtVerify(token, betterAuthSecret);
          return payload;
        }
        throw primaryError;
      }
    }

    const jwks = getRemoteJwks();
    if (!jwks) {
      throw new ApiError(
        401,
        "Token verification is not configured for this signing algorithm",
      );
    }
    const { payload } = await jwtVerify(token, jwks);
    return payload;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(401, "Invalid or expired token");
  }
}

export async function resolveUserFromToken(token: string): Promise<AuthUser> {
  const payload = await verifyJwtPayload(token);

  const possibleId =
    (typeof payload.sub === "string" && payload.sub) ||
    (typeof payload.id === "string" && payload.id) ||
    (typeof payload.userId === "string" && payload.userId);
  const possibleEmail =
    typeof payload.email === "string" ? payload.email.toLowerCase() : undefined;

  const users = getDb().collection<UserDocument>("user");
  let user: UserDocument | null = null;

  if (possibleId && isObjectId(possibleId)) {
    const { ObjectId } = await import("mongodb");
    user = await users.findOne({ _id: new ObjectId(possibleId) });
  }

  if (!user && possibleEmail) {
    user = await users.findOne({ email: possibleEmail });
  }

  if (!user) {
    throw new ApiError(401, "User account no longer exists");
  }

  return toAuthUser(user as UserDocument & { _id: { toString(): string } });
}

export async function verifyTokenForRequest(token: string): Promise<AuthUser> {
  return resolveUserFromToken(token);
}

export function extractBearerToken(header: string | undefined): string | null {
  if (!header) return null;
  const [scheme, token] = header.split(" ");
  if (!scheme || scheme.toLowerCase() !== "bearer" || !token) return null;
  return token.trim() || null;
}

export function safeUserId(user: AuthUser): string {
  return toObjectIdString(user._id);
}
