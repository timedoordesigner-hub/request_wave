/** Postgres "undefined_table" / PostgREST "not in schema cache": a migration has not been run yet. */
export const isMissingTable = (error: { code?: string } | null | undefined) =>
  error?.code === "42P01" || error?.code === "PGRST205";
