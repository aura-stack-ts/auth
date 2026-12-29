import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { SignIn } from "@/@types/index.ts"
import type { ClientContext } from "@/client/context.ts"

export const signIn = (ctx: ClientContext): SignIn => {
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
            return (await redirectIfConfigured(ctx, options, payload)) as ReturnType<SignIn>
        } catch (error) {
            console.error("Error during sign-in:", error)
            return defaultPayload
        }
    }
}
