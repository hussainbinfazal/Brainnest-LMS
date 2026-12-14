import mongoose, { Types } from "mongoose";

export type Serialized<T> =
    // ObjectId becomes string (check this FIRST, because ObjectId also extends object)
    T extends Types.ObjectId ? string
    // Date becomes ISO string after JSON round-trip
    : T extends Date ? string
    // Arrays: serialize each element type
    : T extends readonly unknown[] ? { [K in keyof T]: Serialized<T[K]> }
    // Plain objects: serialize every property
    : T extends object ? { [K in keyof T]: Serialized<T[K]> }
    // Primitives pass through unchanged
    : T;

// Your serializeDocument walks the object tree and converts those into plain strings
export function sharedSerializeDocument<T>(value: T): Serialized<T> {
    if (value === null || value === undefined) {
        return value as Serialized<T>;
    }

    // Mongo ObjectId
    if (value instanceof mongoose.Types.ObjectId) {
        return value.toString() as Serialized<T>;
    }

    // Date
    if (value instanceof Date) {
        return value.toISOString() as Serialized<T>;
    }

    // Array
    if (Array.isArray(value)) {
        return value.map(sharedSerializeDocument) as Serialized<T>;
    }

    // Object
    if (typeof value === "object") {
        const result: any = {};
        for (const key in value as any) {
            result[key] = sharedSerializeDocument((value as any)[key]);
        }
        return result as Serialized<T>;
    }

    return value as Serialized<T>;
}
