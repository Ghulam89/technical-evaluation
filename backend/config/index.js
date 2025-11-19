import dotenv from "dotenv";
dotenv.config();

export const {
  APP_PORT,
  PORT,
  MONGO_URI,
  TOKEN_KEY,
  JWT_SECRET,
  JWT_EXPIRES_IN,
  REFRESH_TOKEN_EXPIRES_IN,
  EMAIL,
  BASE_URL,
  BASEURL,
  PASS,
  CORS_ORIGIN,
  NODE_ENV,
  LOG_LEVEL,
} = process.env;


export const JWT_SECRET_KEY = JWT_SECRET || TOKEN_KEY;
