import Redis from "ioredis";

const PROFILE_CACHE_TTL = Number(process.env.PROFILE_CACHE_TTL) || 300;
const REDIS_URL = process.env.REDIS_URL || "redis://127.0.0.1:6379";

function formatRedisError(err) {
  if (!err) return "Unknown Redis error";
  if (Array.isArray(err.errors) && err.errors.length > 0) {
    return err.errors.map((e) => e?.message || e?.code || String(e)).join("; ");
  }
  return err.message || err.code || String(err);
}

const redis = new Redis(REDIS_URL, {
  family: 4,
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
  connectTimeout: 3000,
  retryStrategy(times) {
    return Math.min(times * 500, 10000);
  },
});

let lastErrorMessage = null;

redis.on("connect", () => {
  lastErrorMessage = null;
  console.log("Redis connected");
});

redis.on("error", (err) => {
  const message = formatRedisError(err);
  if (message !== lastErrorMessage) {
    lastErrorMessage = message;
    console.log("Redis error:", message);
  }
});

/**
 * Check whether the Redis client currently has an active, ready connection.
 * @returns {boolean}
 */
export function isRedisReady() {
  return redis.status === "ready";
}

/**
 * Build the Redis cache key for a user's profile.
 * @param {string} email
 * @returns {string}
 */
export function getProfileCacheKey(email) {
  return `profile:${String(email).trim().toLowerCase()}`;
}

/**
 * Retrieve and parse a JSON value from Redis. Returns null on miss or failure.
 * @param {string} key
 * @returns {Promise<any | null>}
 */
export async function getCache(key) {
  if (!isRedisReady()) {
    return null;
  }

  try {
    const raw = await redis.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.error("Redis getCache error:", formatRedisError(err));
    return null;
  }
}

/**
 * Serialize and store a JSON value in Redis with an optional TTL in seconds.
 * @param {string} key
 * @param {any} value
 * @param {number} [ttlSeconds=PROFILE_CACHE_TTL]
 * @returns {Promise<boolean>}
 */
export async function setCache(key, value, ttlSeconds = PROFILE_CACHE_TTL) {
  if (!isRedisReady()) {
    return false;
  }

  try {
    const payload = JSON.stringify(value);
    if (ttlSeconds > 0) {
      await redis.set(key, payload, "EX", ttlSeconds);
    } else {
      await redis.set(key, payload);
    }
    return true;
  } catch (err) {
    console.error("Redis setCache error:", formatRedisError(err));
    return false;
  }
}

/**
 * Delete a key from Redis.
 * @param {string} key
 * @returns {Promise<boolean>}
 */
export async function deleteCache(key) {
  if (!isRedisReady()) {
    return false;
  }

  try {
    await redis.del(key);
    return true;
  } catch (err) {
    console.error("Redis deleteCache error:", formatRedisError(err));
    return false;
  }
}

/**
 * Invalidate the cached profile for a given user email.
 * @param {string | undefined | null} email
 * @returns {Promise<boolean>}
 */
export async function invalidateProfileCache(email) {
  if (!email) {
    return false;
  }

  return deleteCache(getProfileCacheKey(email));
}

/**
 * Invalidate cached profiles for all populated users referenced by a booking document.
 * @param {{ user?: Array<{ email?: string }> | { email?: string } } | null | undefined} bookingDoc
 * @returns {Promise<void>}
 */
export async function invalidateBookingUsersProfileCache(bookingDoc) {
  const rawUsers = bookingDoc?.user;
  const users = Array.isArray(rawUsers)
    ? rawUsers
    : rawUsers
      ? [rawUsers]
      : [];

  await Promise.all(
    users
      .filter((u) => u && u.email)
      .map((u) => invalidateProfileCache(u.email))
  );
}

export { PROFILE_CACHE_TTL };
export default redis;
