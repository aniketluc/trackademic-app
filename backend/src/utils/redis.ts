import { createClient } from "redis";

const redisUrl = process.env.REDIS_URL || 
  (process.env.REDIS_HOST ? `redis://${process.env.REDIS_HOST}:${process.env.REDIS_PORT || 6379}` : "redis://localhost:6379");

const redisClient = createClient({
  url: redisUrl,
});

redisClient.on("error", (err) => console.log("Redis Client Error", err));

export const connectRedis = async () => {
  if (!redisClient.isOpen) {
    await redisClient.connect();
    console.log("Redis Connected");
  }
};

export type RedisClient = ReturnType<typeof createClient>;
export const getRedisClient = (): RedisClient => redisClient;
