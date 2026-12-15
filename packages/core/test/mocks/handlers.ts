import { http } from "msw/http"
import { handle } from "@test/setup/auth.ts"

const endpoints = [
    /** CSRF token */
    { method: "get", path: "/auth/csrfToken" },
    /** Sessions */
    { method: "get", path: "/auth/session" },
    { method: "patch", path: "/auth/session" },
    /** Sign in */
    { method: "get", path: "/auth/signIn/:providerId" },
    { method: "get", path: "/auth/callback/:providerId" },
    { method: "post", path: "/auth/signIn/credentials" },
    { method: "post", path: "/auth/signIn/magicLink" },
    { method: "get", path: "/auth/signIn/magicLink/verify" },
    /** Sign up */
    { method: "post", path: "/auth/signUp" },
    /** Sign out */
    { method: "post", path: "/auth/signOut" },
    /** OAuth providers */
    { method: "get", path: "/auth/providers/:providerId" },
    { method: "delete", path: "/auth/providers/:providerId" },
    { method: "get", path: "/auth/providers/:providerId/tokens" },
    { method: "post", path: "/authproviders/:providerId/tokens/revoke" },
    { method: "post", path: "/authproviders/:providerId/tokens/refresh" },
    /** Email verification */
    { method: "post", path: "/auth/emailVerification/send" },
    { method: "get", path: "/auth/emailVerification/verify" },
    /** Email change */
    { method: "post", path: "/auth/email/change" },
    { method: "get", path: "/auth/email/change/verify" },
    { method: "get", path: "/auth/email/change/cancel" },
    /** Password management */
    { method: "post", path: "/auth/password/forgot" },
    { method: "get", path: "/auth/password/reset" },
    { method: "get", path: "/auth/password/change" },
] as const

export const handlers = endpoints.map(({ method, path }) =>
    http[method](`https://client.app.com${path}`, async (ctx) => await handle(ctx.request))
)
