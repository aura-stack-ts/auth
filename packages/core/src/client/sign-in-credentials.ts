import { getCSRFToken, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { SignInCredentialsOptions, SignInCredentialsReturn } from "@/@types/client.ts"

export const signInCredentials = (ctx: ClientContext) => {
    return async <Options extends SignInCredentialsOptions>(options: Options): Promise<SignInCredentialsReturn<Options>> => {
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
            const json = await redirectIfConfigured(ctx, options, response)
            return json as unknown as SignInCredentialsReturn<Options>
        } catch (error) {
            console.error("Error during credentials sign-in:", error)
            return { success: false, redirect: false, redirectURL: null } as unknown as SignInCredentialsReturn<Options>
        }
    }
}
