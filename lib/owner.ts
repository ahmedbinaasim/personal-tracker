/**
 * The owner's first name, from NEXT_PUBLIC_OWNER_NAME (optional). It personalises a few lines of copy;
 * without it the app speaks in the second person.
 */
export const OWNER = (process.env.NEXT_PUBLIC_OWNER_NAME ?? "").trim();

/** "Ahmed's" or "Your". */
export const ownersOrYour = OWNER ? `${OWNER}'s` : "Your";
