import { getCSRFToken } from "@/client/get-csrf-token.ts"
import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { SignUpOptions, SignUpReturn } from "@/@types/client.ts"

export const signUp = <SignUpPayload extends Record<string, any> = Record<string, any>>(ctx: ClientContext) => {
    return async <Options extends SignUpOptions<SignUpPayload>>(options: Options): Promise<SignUpReturn<Options>> => {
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
            return await redirectIfConfigured<SignUpReturn<Options>>(ctx, options, payload)
        } catch (error) {
            console.error("Error during sign-up:", error)
            return defaultPayload as unknown as SignUpReturn<Options>
        }
    }
}
