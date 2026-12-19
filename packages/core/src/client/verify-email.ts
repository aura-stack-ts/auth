import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { VerifyEmailOptions, VerifyEmailReturn } from "@/@types/index.ts"

export const verifyEmail = (ctx: ClientContext) => {
    return async <Options extends VerifyEmailOptions>(token: string, options?: Options): Promise<VerifyEmailReturn<Options>> => {
        const defaultPayload = createRedirectErrorPayload({})
        try {
            const redirectTo = ctx.getSafeRedirect(options)
            const response = await ctx.client.get("/emailVerification/verify", {
                searchParams: { token, ...(redirectTo ? { redirectTo } : {}), redirect: false },
            })
            const payload = await parseJsonResponse(response, defaultPayload)
            return await redirectIfConfigured<VerifyEmailReturn<Options>>(ctx, options, payload)
        } catch (error) {
            console.error("Error verifying email:", error)
            return defaultPayload as unknown as VerifyEmailReturn<Options>
        }
    }
}
