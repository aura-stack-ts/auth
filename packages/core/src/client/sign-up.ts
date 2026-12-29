import { getCSRFToken } from "@/client/get-csrf-token.ts"
import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { SignUpClient } from "@/@types/client.ts"
import type { ClientContext } from "@/client/context.ts"

export const signUp = <SignUpPayload extends Record<string, any> = Record<string, any>>(
    ctx: ClientContext
): SignUpClient<SignUpPayload> => {
    return async (options) => {
        const defaultPayload = createRedirectErrorPayload({})
        try {
            const csrfToken = await getCSRFToken(ctx)
            const redirectTo = ctx.getSafeRedirect(options)
            // @ts-ignore
            const response = await ctx.client.post("/signUp", {
                body: options.payload,
                searchParams: {
                    ...(redirectTo ? { redirectTo } : {}),
                    redirect: false,
                },
                headers: {
                    "X-CSRF-Token": csrfToken,
                },
            })
            // @ts-ignore
            const payload = await parseJsonResponse(response, defaultPayload)
            return await redirectIfConfigured<SignUpClient<SignUpPayload>>(ctx, options, payload)
        } catch (error) {
            console.error("Error during sign-up:", error)
            return defaultPayload as unknown as SignUpClient<SignUpPayload>
        }
    }
}
