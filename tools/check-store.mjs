import postgres from "postgres";
// Read-only setup checks. Never print credentials or customer data.
const sql = postgres(process.env.SUPABASE_DB_URL, { ssl: "require", prepare: false, connect_timeout: 10, max: 1 });
try {
  console.log("Tables", await sql.unsafe("select table_name from information_schema.tables where table_schema='threepees' order by table_name"));
  console.log("Auth accounts", await sql.unsafe("select id,email_confirmed_at is not null as confirmed from auth.users"));
  console.log("Published catalogue", await sql.unsafe("select count(*) as products,sum(stock) as units from threepees.products where status='published'"));
} catch (error) {
  console.error("Database check failed", error.code || error.name);
  process.exitCode = 1;
} finally { await sql.end({ timeout: 1 }); }
