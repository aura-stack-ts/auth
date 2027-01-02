import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { ResetPasswordClient } from "@/@types/index.ts"

export const resetPassword = (ctx: ClientContext): ResetPasswordClient => {
    return async (options) => {
        const defaultPayload = createRedirectErrorPayload({})
        try {
            const redirectTo = ctx.getSafeRedirect(options)
            const response = await ctx.client.post("/password/reset", {
                body: options.payload,
                searchParams: { ...(redirectTo ? { redirectTo } : {}), redirect: false },
            })
            const payload = await parseJsonResponse(response, defaultPayload)
            return await redirectIfConfigured<ResetPasswordClient>(ctx, options, payload)
        } catch (error) {
            console.error("Error during reset password:", error)
            return defaultPayload as unknown as ResetPasswordClient
        }
    }
}
