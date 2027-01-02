import { getCSRFToken } from "@/client/get-csrf-token.ts"
import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { SignOutClient } from "@/@types/index.ts"
import type { ClientContext } from "@/client/context.ts"

export const signOut = (ctx: ClientContext): SignOutClient => {
    return async (options) => {
        const defaultPayload = createRedirectErrorPayload({})
        try {
            const redirectTo = ctx.getSafeRedirect(options)
            const csrfToken = await getCSRFToken(ctx)
            const response = await ctx.client.post("/signOut", {
                searchParams: {
                    ...(redirectTo ? { redirectTo } : {}),
                    redirect: false,
                    token_type_hint: "session_token",
                },
                headers: { "X-CSRF-Token": csrfToken },
            })
            const payload = await parseJsonResponse(response, defaultPayload)
            return await redirectIfConfigured<SignOutClient>(ctx, options, payload)
        } catch (error) {
            console.error("Error during sign-out:", error)
            return defaultPayload as unknown as SignOutClient
        }
    }
}
