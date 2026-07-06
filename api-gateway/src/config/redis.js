const { createClient } = require("redis");
require("dotenv").config();

const CACHE_TTL_SECONDS = 60;

const CACHE_KEYS = {
  services: "/api/services",
  rankings: "/api/rankings/top",
};

const redisClient = createClient({
  url: process.env.REDIS_URL,
  socket: {
    connectTimeout: 2000,
    reconnectStrategy: (retries) => (retries >= 1 ? false : 100),
  },
});

redisClient.on("error", (error) => {
  console.error("Redis error:", error.message);
});

let connectionPromise = null;

const ensureConnection = async () => {
  if (redisClient.isReady) {
    return true;
  }

  if (!connectionPromise) {
    connectionPromise = redisClient
      .connect()
      .then(() => {
        console.log("Redis connected");
        return true;
      })
      .catch((error) => {
        console.error("Redis unavailable, continuing without cache:", error.message);
        return false;
      })
      .finally(() => {
        connectionPromise = null;
      });
  }

  return connectionPromise;
};

const getCachedValue = async (key) => {
  try {
    if (!(await ensureConnection())) {
      return null;
    }

    const cachedValue = await redisClient.get(key);
    return cachedValue ? JSON.parse(cachedValue) : null;
  } catch (error) {
    console.error(`Redis GET error (${key}):`, error.message);
    return null;
  }
};

const setCachedValue = async (key, value) => {
  try {
    if (!(await ensureConnection())) {
      return;
    }

    await redisClient.set(key, JSON.stringify(value), {
      EX: CACHE_TTL_SECONDS,
    });
  } catch (error) {
    console.error(`Redis SET error (${key}):`, error.message);
  }
};

const invalidateCache = async (...keys) => {
  try {
    if (!(await ensureConnection())) {
      return;
    }

    await redisClient.del(keys);
  } catch (error) {
    console.error("Redis invalidation error:", error.message);
  }
};

module.exports = {
  CACHE_KEYS,
  getCachedValue,
  setCachedValue,
  invalidateCache,
};
