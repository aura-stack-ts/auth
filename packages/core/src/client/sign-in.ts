import { redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { LiteralUnion, BuiltInOAuthProvider, SignInOptions, SignInReturn } from "@/@types/index.ts"

export const signIn = (ctx: ClientContext) => {
    return async <Options extends SignInOptions>(
        oauth: LiteralUnion<BuiltInOAuthProvider>,
        options?: Options
    ): Promise<SignInReturn<Options>> => {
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
            const json = await redirectIfConfigured(ctx, options, response, "signInURL")
            return json as unknown as SignInReturn<Options>
        } catch (error) {
            console.error("Error during sign-in:", error)
            return { success: false, redirect: false, signInURL: null } as unknown as SignInReturn<Options>
        }
    }
}
