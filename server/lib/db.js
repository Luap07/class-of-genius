
import dotenv from "dotenv";
import pg from "pg";
import path from "path";
import { fileURLToPath } from "url";

const { Pool } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const projectRoot = path.resolve(__dirname, "../..");
const envPath = path.join(projectRoot, ".env");

console.log("");
console.log("==============================================");
console.log("DATABASE CONFIGURATION");
console.log("==============================================");
console.log("Project root:", projectRoot);
console.log(".env path:", envPath);

// Load root .env
dotenv.config({
  path: envPath,
  override: false,
});

const databaseUrl = process.env.DATABASE_URL?.trim();

console.log("DATABASE_URL exists:", Boolean(databaseUrl));

if (!databaseUrl) {
  throw new Error(
    `DATABASE_URL is missing. Expected it in: ${envPath}`
  );
}

// Validate connection string without exposing credentials.
try {
  const database = new URL(databaseUrl);

  console.log("Database protocol:", database.protocol);
  console.log("Database host:", database.hostname);
  console.log("Database port:", database.port || "5432");
  console.log("Database name:", database.pathname);
} catch (error) {
  console.error("Invalid DATABASE_URL:", error.message);
  throw new Error("Your DATABASE_URL is not a valid PostgreSQL connection string.");
}

console.log("==============================================");
console.log("");

// Create one shared PostgreSQL pool.
const pool = new Pool({
  connectionString: databaseUrl,

  ssl: {
    rejectUnauthorized: false,
  },

  max: 10,

  idleTimeoutMillis: 30000,

  connectionTimeoutMillis: 20000,

  keepAlive: true,

  keepAliveInitialDelayMillis: 10000,

  application_name: "scholiqen-server",
});

// Log new database connections.
pool.on("connect", () => {
  console.log("PostgreSQL client connected.");
});

// Catch unexpected idle-client errors.
pool.on("error", (error) => {
  console.error("");
  console.error("POSTGRESQL POOL ERROR");
  console.error("Message:", error?.message);
  console.error("Code:", error?.code);
  console.error("Detail:", error?.detail);
  console.error("");
});

// Test the database before completing module initialization.
try {
  console.log("Testing Neon PostgreSQL connection...");

  const result = await pool.query(
    "SELECT NOW() AS current_time"
  );

  console.log("");
  console.log("NEON DATABASE CONNECTION SUCCESSFUL");
  console.log("Database time:", result.rows[0]?.current_time);
  console.log("==============================================");
  console.log("");
} catch (error) {
  console.error("");
  console.error("NEON DATABASE CONNECTION FAILED");
  console.error("Message:", error?.message);
  console.error("Code:", error?.code);
  console.error("Detail:", error?.detail);
  console.error("==============================================");
  console.error("");

  // Keep the server running so the actual database error
  // can also be investigated through its API routes.
}

export default pool;
