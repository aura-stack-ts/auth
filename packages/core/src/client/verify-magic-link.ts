import { redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { VerifyMagicLinkOptions, VerifyMagicLinkReturn } from "@/@types/index.ts"

export const verifyMagicLink = (ctx: ClientContext) => {
    return async <Options extends VerifyMagicLinkOptions>(
        token: string,
        options?: Options
    ): Promise<VerifyMagicLinkReturn<Options>> => {
        try {
            const redirectTo = ctx.getSafeRedirect(options)
            const response = await ctx.client.get("/signIn/magicLink/verify", {
                searchParams: { token, ...(redirectTo ? { redirectTo } : {}), redirect: false },
            })
            const json = await redirectIfConfigured(ctx, options, response)
            return json as unknown as VerifyMagicLinkReturn<Options>
        } catch (error) {
            console.error("Error verifying magic link:", error)
            return { success: false, redirect: false, redirectURL: null } as unknown as VerifyMagicLinkReturn<Options>
        }
    }
}
