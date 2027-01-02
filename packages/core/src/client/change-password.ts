import { getCSRFToken } from "@/client/get-csrf-token.ts"
import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { ChangePasswordClient } from "@/@types/index.ts"

export const changePassword = (ctx: ClientContext): ChangePasswordClient => {
    return async (options) => {
        const defaultPayload = createRedirectErrorPayload({})
        try {
            const redirectTo = ctx.getSafeRedirect(options)
            const csrfToken = await getCSRFToken(ctx)
            const response = await ctx.client.post("/password/change", {
                body: options.payload,
                searchParams: { ...(redirectTo ? { redirectTo } : {}), redirect: false },
                headers: { "X-CSRF-Token": csrfToken },
            })
            const payload = await parseJsonResponse(response, defaultPayload)
            return await redirectIfConfigured<ChangePasswordClient>(ctx, options, payload)
        } catch (error) {
            console.error("Error during change password:", error)
            return defaultPayload as unknown as ChangePasswordClient
        }
    }
}
