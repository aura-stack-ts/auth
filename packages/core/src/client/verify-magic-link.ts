import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { VerifyMagicLinkClient } from "@/@types/index.ts"

export const verifyMagicLink = (ctx: ClientContext): VerifyMagicLinkClient => {
    return async (token, options) => {
        const defaultPayload = createRedirectErrorPayload({})
        try {
            const redirectTo = ctx.getSafeRedirect(options)
            const response = await ctx.client.get("/signIn/magicLink/verify", {
                searchParams: { token, ...(redirectTo ? { redirectTo } : {}), redirect: false },
            })
            const payload = await parseJsonResponse(response, defaultPayload)
            return await redirectIfConfigured<VerifyMagicLinkClient>(ctx, options, payload)
        } catch (error) {
            console.error("Error verifying magic link:", error)
            return defaultPayload as unknown as VerifyMagicLinkClient
        }
    }
}
