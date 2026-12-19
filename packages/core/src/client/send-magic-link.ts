import { getCSRFToken } from "@/client/get-csrf-token.ts"
import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { SendMagicLinkOptions, SendMagicLinkReturn } from "@/@types/index.ts"

export const sendMagicLink = (ctx: ClientContext) => {
    return async <Options extends SendMagicLinkOptions>(
        email: string,
        options?: Options
    ): Promise<SendMagicLinkReturn<Options>> => {
        const defaultPayload = createRedirectErrorPayload({})

        try {
            const redirectTo = ctx.getSafeRedirect(options)
            const csrfToken = await getCSRFToken(ctx)
            const response = await ctx.client.post("/signIn/magicLink", {
                body: { email },
                searchParams: { ...(redirectTo ? { redirectTo } : {}), redirect: false },
                headers: { "X-CSRF-Token": csrfToken },
            })
            const payload = await parseJsonResponse(response, defaultPayload)
            return await redirectIfConfigured<SendMagicLinkReturn<Options>>(ctx, options, payload)
        } catch (error) {
            console.error("Error sending magic link:", error)
            return defaultPayload as unknown as SendMagicLinkReturn<Options>
        }
    }
}
