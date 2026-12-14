import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import { database } from "../backend/database.js";

export async function localDatabase(directory) {
  const pg = new PGlite(directory);
  await pg.exec("CREATE TABLE IF NOT EXISTS public.local_migrations (name text PRIMARY KEY)");
  for (const name of fs.readdirSync("supabase/migrations").filter(n => n.endsWith(".sql")).sort()) {
    if ((await pg.query("SELECT name FROM public.local_migrations WHERE name=$1", [name])).rows.length) continue;
    await pg.transaction(async tx => {
      await tx.exec(fs.readFileSync("supabase/migrations/" + name, "utf8"));
      await tx.query("INSERT INTO public.local_migrations VALUES ($1)", [name]);
    });
  }
  const query = client => (text, args) => client.query(text, args);
  const DB = database(query(pg), fn => pg.transaction(tx => fn(query(tx))));
  return { pg, DB };
}
