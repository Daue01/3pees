import postgres from "postgres";

// Only server-authored SQL is accepted. All values are sent as bound parameters.
export function database(query, transaction) {
  function prepare(text, args = []) {
    const execute = (run = query) => run(text, args);
    return {
      bind: (...values) => prepare(text, values),
      async first() { return (await execute()).rows[0] ?? null; },
      async all() { return { results: (await execute()).rows }; },
      async run(run) {
        const result = await execute(run);
        return { meta: { changes: result.affectedRows } };
      },
    };
  }
  return {
    prepare,
    batch: statements => transaction(async run => {
      const results = [];
      for (const statement of statements) results.push(await statement.run(run));
      return results;
    }),
  };
}

export function connect(url) {
  if (!url) return null;
  const sql = postgres(url, {
    prepare: false, // Supavisor transaction mode
    ssl: "verify-full",
    types: { int8: { to: 20, from: [20], serialize: String, parse: Number } },
    max: 3,
    idle_timeout: 15,
    connect_timeout: 8,
  });
  const query = client => async (text, params) => {
    const rows = await client.unsafe(text, params);
    return { rows, affectedRows: rows.count };
  };
  return database(query(sql), fn => sql.begin(tx => fn(query(tx))));
}
