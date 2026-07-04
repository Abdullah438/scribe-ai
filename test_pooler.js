import fs from 'fs';
import postgres from 'postgres';

const envPath = '/home/abdullah/Dev/Fullstack/Scribe/.env';
const envContent = fs.readFileSync(envPath, 'utf8');

const match = envContent.match(/DATABASE_URL=["']?([^"'\n]+)/);
if (!match || !match[1]) {
  console.error("DATABASE_URL not found!");
  process.exit(1);
}

const originalUrl = match[1].trim();
const url = new URL(originalUrl);

// Construct pooler URL
const projectRef = 'pdskpmopkqvnizyqlbci';
const password = url.password;
const poolerHost = 'aws-0-ap-south-1.pooler.supabase.com';
const poolerPort = '6543'; // Transaction pooler
const poolerUser = `postgres.${projectRef}`;

const poolerUrl = `postgresql://${poolerUser}:${password}@${poolerHost}:${poolerPort}/postgres?sslmode=require`;

console.log("Original Host:", url.host);
console.log("Attempting to connect to pooler host...");

const sql = postgres(poolerUrl);

async function run() {
  const result = await sql`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`;
  console.log("Success! Connected to Supabase via IPv4 pooler.");
  console.log("Tables:", result.map(t => t.table_name));

  const docs = await sql`SELECT id, title, user_id FROM documents LIMIT 5`;
  console.log("Documents Sample:", docs);

  await sql.end();
}

run().catch(err => {
  console.error("Connection failed:", err.message);
  process.exit(1);
});
