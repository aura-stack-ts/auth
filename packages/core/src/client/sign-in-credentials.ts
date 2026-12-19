import { getCSRFToken } from "@/client/get-csrf-token.ts"
import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { SignInCredentialsOptions, SignInCredentialsReturn } from "@/@types/client.ts"

export const signInCredentials = (ctx: ClientContext) => {
    return async <Options extends SignInCredentialsOptions>(options: Options): Promise<SignInCredentialsReturn<Options>> => {
        const defaultPayload = createRedirectErrorPayload({})
        try {
            const csrfToken = await getCSRFToken(ctx)
            const redirectTo = ctx.getSafeRedirect(options)
            const response = await ctx.client.post("/signIn/credentials", {
                body: options.payload,
                searchParams: {
                    ...(redirectTo ? { redirectTo } : {}),
                    redirect: false,
                },
                headers: {
                    "X-CSRF-Token": csrfToken,
                    "Content-Type": "application/json",
                },
            })
            const payload = await parseJsonResponse(response, defaultPayload)
            return await redirectIfConfigured<SignInCredentialsReturn<Options>>(ctx, options, payload)
        } catch (error) {
            console.error("Error during credentials sign-in:", error)
            return defaultPayload as unknown as SignInCredentialsReturn<Options>
        }
    }
}
