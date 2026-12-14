import { redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { VerifyEmailOptions, VerifyEmailReturn } from "@/@types/index.ts"

export const verifyEmail = (ctx: ClientContext) => {
    return async <Options extends VerifyEmailOptions>(token: string, options?: Options): Promise<VerifyEmailReturn<Options>> => {
        try {
            const redirectTo = ctx.getSafeRedirect(options)
            const response = await ctx.client.get("/emailVerification/verify", {
                searchParams: { token, ...(redirectTo ? { redirectTo } : {}), redirect: false },
            })
            const json = await redirectIfConfigured(ctx, options, response)
            return json as unknown as VerifyEmailReturn<Options>
        } catch (error) {
            console.error("Error verifying email:", error)
            return { success: false, redirect: false, redirectURL: null } as unknown as VerifyEmailReturn<Options>
        }
    }
}
