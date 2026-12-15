import { defineRelationsPart } from "drizzle-orm";

import { account } from "./tables/account";
import { invitation } from "./tables/invitation";
import { member } from "./tables/member";
import { organization } from "./tables/organization";
import { passkey } from "./tables/passkey";
import { session } from "./tables/session";
import { twoFactor } from "./tables/two-factor";
import { user } from "./tables/user";
import { verification } from "./tables/verification";

/**
 * How the Better Auth tables link together, for Drizzle's relational queries
 * (`db.query.user.findFirst({ with: { sessions: true } })`).
 */
export const authRelations = defineRelationsPart(
  {
    user,
    session,
    account,
    verification,
    // #if twofactor
    twoFactor,
    // #endif
    // #if passkey
    passkey,
    // #endif
    // #if org
    organization,
    member,
    invitation,
    // #endif
  },
  (r) => ({
    user: {
      sessions: r.many.session({
        from: r.user.id,
        to: r.session.userId,
      }),
      accounts: r.many.account({
        from: r.user.id,
        to: r.account.userId,
      }),
      // #if twofactor
      twoFactors: r.many.twoFactor({
        from: r.user.id,
        to: r.twoFactor.userId,
      }),
      // #endif
      // #if passkey
      passkeys: r.many.passkey({
        from: r.user.id,
        to: r.passkey.userId,
      }),
      // #endif
      // #if org
      members: r.many.member({
        from: r.user.id,
        to: r.member.userId,
      }),
      invitations: r.many.invitation({
        from: r.user.id,
        to: r.invitation.inviterId,
      }),
      // #endif
    },
    session: {
      user: r.one.user({
        from: r.session.userId,
        to: r.user.id,
      }),
    },
    account: {
      user: r.one.user({
        from: r.account.userId,
        to: r.user.id,
      }),
    },
    // #if twofactor
    twoFactor: {
      user: r.one.user({
        from: r.twoFactor.userId,
        to: r.user.id,
      }),
    },
    // #endif
    // #if passkey
    passkey: {
      user: r.one.user({
        from: r.passkey.userId,
        to: r.user.id,
      }),
    },
    // #endif
    // #if org
    organization: {
      members: r.many.member({
        from: r.organization.id,
        to: r.member.organizationId,
      }),
      invitations: r.many.invitation({
        from: r.organization.id,
        to: r.invitation.organizationId,
      }),
    },
    member: {
      organization: r.one.organization({
        from: r.member.organizationId,
        to: r.organization.id,
      }),
      user: r.one.user({
        from: r.member.userId,
        to: r.user.id,
      }),
    },
    invitation: {
      organization: r.one.organization({
        from: r.invitation.organizationId,
        to: r.organization.id,
      }),
      user: r.one.user({
        from: r.invitation.inviterId,
        to: r.user.id,
      }),
    },
    // #endif
  }),
);
