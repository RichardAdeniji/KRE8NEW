/**
 * Row Level Security helpers for Prisma + Neon.
 *
 * Policies read:
 *   current_setting('app.current_user_id', true)
 *   current_setting('app.current_role', true)
 *
 * Always run sensitive queries inside withRlsContext so SET LOCAL
 * and the query share the same transaction.
 */

function roleFromUser(user) {
  if (!user) return 'user';

  const userType = String(user.userType || '').toLowerCase();
  const role = String(user.role || '').toLowerCase();

  if (userType === 'super_admin' || role === 'super_admin') return 'super_admin';
  if (
    userType === 'admin' ||
    role === 'admin' ||
    role === 'moderator'
  ) {
    return 'admin';
  }
  if (userType === 'creative') return 'creative';
  return 'user';
}

/** Resolve JWT payload id (supports both id and userId). */
function userIdFromAuth(user) {
  if (!user) return '';
  return String(user.id || user.userId || '');
}

/**
 * @param {import('@prisma/client').PrismaClient} prisma
 * @param {{ userId?: string, role?: string }} ctx
 * @param {(tx: import('@prisma/client').Prisma.TransactionClient) => Promise<any>} fn
 */
async function withRlsContext(prisma, ctx, fn) {
  const userId = ctx?.userId != null ? String(ctx.userId) : '';
  const role = ctx?.role ? String(ctx.role).toLowerCase() : 'user';

  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.current_user_id', ${userId}, true)`;
    await tx.$executeRaw`SELECT set_config('app.current_role', ${role}, true)`;
    return fn(tx);
  });
}

/**
 * Convenience: build context from Express req.user (JWT payload).
 */
function contextFromReq(req) {
  return {
    userId: userIdFromAuth(req?.user),
    role: roleFromUser(req?.user),
  };
}

/**
 * Service / system context for inserts that target another user
 * (notifications, webhooks). Only call from trusted server code.
 */
function serviceAdminContext() {
  return { userId: '', role: 'super_admin' };
}

module.exports = {
  withRlsContext,
  roleFromUser,
  userIdFromAuth,
  contextFromReq,
  serviceAdminContext,
};
