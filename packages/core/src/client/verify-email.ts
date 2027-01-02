import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { VerifyEmailClient } from "@/@types/index.ts"

export const verifyEmail = (ctx: ClientContext): VerifyEmailClient => {
    return async (token, options) => {
        const defaultPayload = createRedirectErrorPayload({})
        try {
            const redirectTo = ctx.getSafeRedirect(options)
            const response = await ctx.client.get("/emailVerification/verify", {
                searchParams: { token, ...(redirectTo ? { redirectTo } : {}), redirect: false },
            })
            const payload = await parseJsonResponse(response, defaultPayload)
            return await redirectIfConfigured<VerifyEmailClient>(ctx, options, payload)
        } catch (error) {
            console.error("Error verifying email:", error)
            return defaultPayload as unknown as VerifyEmailClient
        }
    }
}
