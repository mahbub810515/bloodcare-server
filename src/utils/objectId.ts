import { ObjectId } from "mongodb";
import { ApiError } from "./ApiError.js";

export function isObjectId(value: unknown): value is string {
  return typeof value === "string" && /^[a-f\d]{24}$/i.test(value);
}

export function parseObjectId(value: unknown, label = "id"): ObjectId {
  if (typeof value !== "string" || !isObjectId(value)) {
    throw new ApiError(400, `Invalid ${label}`);
  }
  return new ObjectId(value);
}

export function toObjectIdString(value: ObjectId | string): string {
  return value instanceof ObjectId ? value.toString() : value;
}
