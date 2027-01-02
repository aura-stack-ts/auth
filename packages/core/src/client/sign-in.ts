import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { SignInClient } from "@/@types/index.ts"
import type { ClientContext } from "@/client/context.ts"

export const signIn = (ctx: ClientContext): SignInClient => {
    return async (oauth, options) => {
        const defaultPayload = createRedirectErrorPayload({ redirect: "signInURL" })
        try {
            const redirectTo = ctx.getSafeRedirect(options)
            // @ts-ignore
            const response = await ctx.client.get("/signIn/:oauth", {
                params: {
                    oauth,
                },
                searchParams: {
                    ...(redirectTo ? { redirectTo } : {}),
                    redirect: false,
                },
            })
            const payload = await parseJsonResponse(response, defaultPayload)
            return await redirectIfConfigured<SignInClient>(ctx, options, payload)
        } catch (error) {
            console.error("Error during sign-in:", error)
            return defaultPayload
        }
    }
}
