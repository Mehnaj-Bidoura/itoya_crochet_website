import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { eq } from 'drizzle-orm';

const INITIAL_OWNER_EMAILS = new Set(
  [
    process.env.OWNER_EMAIL?.toLowerCase().trim(),
    'm.bidoura68@gmail.com',
  ].filter(Boolean) as string[],
);

export async function getOrCreateUser(
  uid: string,
  email: string,
  name?: string | null,
) {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.uid, uid))
    .limit(1);

  const isDesignatedOwner = INITIAL_OWNER_EMAILS.has(normalizedEmail);

  if (existing.length > 0) {
    const current = existing[0];
    if (isDesignatedOwner && current.role !== 'owner') {
      const updated = await db
        .update(users)
        .set({ role: 'owner', name: name || current.name })
        .where(eq(users.uid, uid))
        .returning();
      return updated[0];
    }
    return current;
  }

  const assignedRole = isDesignatedOwner ? 'owner' : 'customer';

  const result = await db
    .insert(users)
    .values({
      uid,
      email: normalizedEmail,
      name: name ?? null,
      role: assignedRole,
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email: normalizedEmail,
        name: name ?? null,
      },
    })
    .returning();

  return result[0];
}
