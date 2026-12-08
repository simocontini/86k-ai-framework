import { createClient } from "../../../../../packages/contracts/src/generated/client.mjs";

/** Same-origin, cookie-authenticated client for the reference UI (API-2). */
export const notesClient = createClient();
