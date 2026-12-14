import { redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { ResetPasswordOptions, ResetPasswordReturn } from "@/@types/index.ts"

export const resetPassword = (ctx: ClientContext) => {
    return async <Options extends ResetPasswordOptions>(options: Options): Promise<ResetPasswordReturn<Options>> => {
        try {
            const redirectTo = ctx.getSafeRedirect(options)
            const response = await ctx.client.post("/password/reset", {
                body: options.payload,
                searchParams: { ...(redirectTo ? { redirectTo } : {}), redirect: false },
            })
            const json = await redirectIfConfigured(ctx, options, response)
            return json as unknown as ResetPasswordReturn<Options>
        } catch (error) {
            console.error("Error during reset password:", error)
            return { success: false, redirect: false, redirectURL: null } as unknown as ResetPasswordReturn<Options>
        }
    }
}
