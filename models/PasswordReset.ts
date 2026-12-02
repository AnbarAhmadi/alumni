// Password reset model (Week 11): the rows of the "password_resets" table (ddd.md, Password reset).
// Only the SHA-256 hash of a reset token is stored and looked up, never the token. No HTTP code.
import { prisma } from "@/lib/prisma";
import { scrubError } from "@/lib/redact";

export type PasswordResetRow = { id: number; userId: number; expiresAt: Date; usedAt: Date | null };

export const PasswordResetModel = {
  async create(data: { userId: number; tokenHash: string; expiresAt: Date }): Promise<void> {
    await prisma.passwordReset.create({ data, select: { id: true } });
  },

  // The reset with this token hash, or null. Whether it is expired or used is up to the caller.
  async findByTokenHash(tokenHash: string): Promise<PasswordResetRow | null> {
    return prisma.passwordReset.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, expiresAt: true, usedAt: true },
    });
  },

  // Uses the token, in one transaction: marks it used only while it is unused and not expired
  // (so two requests at once can't both pass), stores the new password hash, marks the user's
  // other open tokens used, and deletes ALL of the user's sessions. False if the token was
  // used or expired in the meantime (nothing is changed then).
  async redeem(id: number, userId: number, passwordHash: string): Promise<boolean> {
    try {
      return await prisma.$transaction(async (tx) => {
        const now = new Date();
        const marked = await tx.passwordReset.updateMany({
          where: { id, userId, usedAt: null, expiresAt: { gt: now } },
          data: { usedAt: now },
        });
        if (marked.count !== 1) return false;
        await tx.user.update({ where: { id: userId }, data: { passwordHash }, select: { id: true } });
        await tx.passwordReset.updateMany({ where: { userId, usedAt: null }, data: { usedAt: now } });
        await tx.session.deleteMany({ where: { userId } });
        return true;
      });
    } catch (err) {
      scrubError(err); // Prisma prints the query's arguments, passwordHash included
      throw err;
    }
  },
};
