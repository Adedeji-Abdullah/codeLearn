/**
 * The better-auth client for the browser.
 *
 * It talks to /api/auth/* - which Next.js forwards to our backend (see the
 * `rewrites` in next.config.ts). Because the browser only ever talks to OUR
 * domain, the session cookie is a normal first-party cookie.
 *
 * Common uses:
 *   const { data: session, isPending } = authClient.useSession();   // in a component
 *   await authClient.signIn.email({ email, password });
 *   await authClient.signIn.social({ provider: "google", callbackURL: "/" });
 *   await authClient.signOut();
 */
import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  plugins: [
    // Tells TypeScript that `session.user.role` exists (it's added by our backend config).
    inferAdditionalFields({
      user: { role: { type: "string", required: false, input: false } },
    }),
  ],
});

export const { useSession, signIn, signUp, signOut } = authClient;

export type SessionUser = NonNullable<ReturnType<typeof authClient.useSession>["data"]>["user"];
