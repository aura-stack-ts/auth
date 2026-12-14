import { redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { ForgotPasswordOptions, ForgotPasswordReturn } from "@/@types/index.ts"

export const forgotPassword = (ctx: ClientContext) => {
    return async <Options extends ForgotPasswordOptions>(
        email: string,
        options?: Options
    ): Promise<ForgotPasswordReturn<Options>> => {
        try {
            const redirectTo = ctx.getSafeRedirect(options)
            const response = await ctx.client.post("/password/forgot", {
                body: { email },
                searchParams: { ...(redirectTo ? { redirectTo } : {}), redirect: false },
            })
            const json = await redirectIfConfigured(ctx, options, response)
            return json as unknown as ForgotPasswordReturn<Options>
        } catch (error) {
            console.error("Error during forgot password:", error)
            return { success: false, redirect: false, redirectURL: null } as unknown as ForgotPasswordReturn<Options>
        }
    }
}
