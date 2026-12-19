import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { VerifyMagicLinkOptions, VerifyMagicLinkReturn } from "@/@types/index.ts"

export const verifyMagicLink = (ctx: ClientContext) => {
    return async <Options extends VerifyMagicLinkOptions>(
        token: string,
        options?: Options
    ): Promise<VerifyMagicLinkReturn<Options>> => {
        const defaultPayload = createRedirectErrorPayload({})
        try {
            const redirectTo = ctx.getSafeRedirect(options)
            const response = await ctx.client.get("/signIn/magicLink/verify", {
                searchParams: { token, ...(redirectTo ? { redirectTo } : {}), redirect: false },
            })
            const payload = await parseJsonResponse(response, defaultPayload)
            return await redirectIfConfigured<VerifyMagicLinkReturn<Options>>(ctx, options, payload)
        } catch (error) {
            console.error("Error verifying magic link:", error)
            return defaultPayload as VerifyMagicLinkReturn<Options>
        }
    }
}
