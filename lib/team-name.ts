// Display only: DB names keep their "[Team] " prefix, which importer matching relies on.
export const displayTeamName = (name: string) => name.replace(/^\s*\[team\]\s*-?\s*/i, "").trim() || name;
