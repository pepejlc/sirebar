import path from "path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const dbHost = process.env.DB_HOST || "127.0.0.1";
const loopbackHosts = ["127.0.0.1", "::1", "localhost"];

export const config = {
  port: Number(process.env.PORT || 4000),
  db: {
    host: dbHost,
    port: Number(process.env.DB_PORT || 3307),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "sirebar_maria2025",
    allowPublicKeyRetrieval:
      process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === "true" ||
      loopbackHosts.includes(dbHost.toLowerCase()),
  },
  jwtSecret: process.env.JWT_SECRET || "sirebar-web-dev-secret-change-me",
  jwtExpiresIn: "12h",
};
