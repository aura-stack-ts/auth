import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { LiteralUnion, BuiltInOAuthProvider, SignInOptions, SignInReturn } from "@/@types/index.ts"

export const signIn = (ctx: ClientContext) => {
    return async <Options extends SignInOptions>(
        oauth: LiteralUnion<BuiltInOAuthProvider>,
        options?: Options
    ): Promise<SignInReturn<Options>> => {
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
            return await redirectIfConfigured<SignInReturn<Options>>(ctx, options, payload)
        } catch (error) {
            console.error("Error during sign-in:", error)
            return defaultPayload as unknown as SignInReturn<Options>
        }
    }
}
