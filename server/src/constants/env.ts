const getEnv = (key: string, defaultValue?: string): string => {
  const value = process.env[key] || defaultValue;

  if (value === undefined) {
    throw Error(`Missing String environment variable for ${key}`);
  }

  return value;
};

export const NODE_ENV = getEnv("NODE_ENV", "development");
export const PORT = getEnv("PORT", "3001");
export const MONGO_URI = getEnv("MONGO_URI");
export const APP_ORIGIN = getEnv("APP_ORIGIN");
export const JWT_SECRET = getEnv("JWT_SECRET");
export const JWT_REFRESH_SECRET = getEnv("JWT_REFRESH_SECRET");
export const EMAIL_SENDER = getEnv("EMAIL_SENDER");
export const RESEND_API_KEY = getEnv("RESEND_API_KEY");
export const VNPAY_CONFIG = {
  tmnCode: getEnv("VNPAY_TMN_CODE"),
  secureSecret: getEnv("VNPAY_HASH_SECRET"),
  vnpayHost: getEnv("VNPAY_BASE_URL"),
  // returnUrl: getEnv("VNPAY_RETURN_URL"),
  // ipnUrl: getEnv("VNPAY_IPN_URL"),
};
export const REDIS_HOST = getEnv("REDIS_HOST");
export const REDIS_PORT = getEnv("REDIS_PORT");
export const REDIS_PASSWORD = getEnv("REDIS_PASSWORD");
export const REDIS_USERNAME = getEnv("REDIS_USERNAME");