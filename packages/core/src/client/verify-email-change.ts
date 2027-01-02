import { getCSRFToken } from "@/client/get-csrf-token.ts"
import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { VerifyEmailChangeClient } from "@/@types/index.ts"

export const verifyEmailChange = (ctx: ClientContext): VerifyEmailChangeClient => {
    return async (options) => {
        const defaultPayload = createRedirectErrorPayload({})
        try {
            const redirectTo = ctx.getSafeRedirect(options)
            const csrfToken = await getCSRFToken(ctx)
            const response = await ctx.client.get("/email/change/verify", {
                searchParams: { token: options.payload.token, ...(redirectTo ? { redirectTo } : {}), redirect: false },
                headers: { "X-CSRF-Token": csrfToken },
            })
            const payload = await parseJsonResponse(response, defaultPayload)
            return await redirectIfConfigured<VerifyEmailChangeClient>(ctx, options, payload)
        } catch (error) {
            console.error("Error verifying email change:", error)
            return defaultPayload as unknown as VerifyEmailChangeClient
        }
    }
}
