import { getCSRFToken } from "@/client/get-csrf-token.ts"
import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { SignOutOptions, SignOutReturn } from "@/@types/index.ts"

export const signOut = (ctx: ClientContext) => {
    return async <Options extends SignOutOptions>(options?: Options): Promise<SignOutReturn<Options>> => {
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
            return await redirectIfConfigured<SignOutReturn<Options>>(ctx, options, payload)
        } catch (error) {
            console.error("Error during sign-out:", error)
            return defaultPayload as unknown as SignOutReturn<Options>
        }
    }
}
