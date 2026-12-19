import { getCSRFToken } from "@/client/get-csrf-token.ts"
import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { VerifyEmailChangeOptions, VerifyEmailChangeReturn } from "@/@types/index.ts"

export const verifyEmailChange = (ctx: ClientContext) => {
    return async <Options extends VerifyEmailChangeOptions>(options: Options): Promise<VerifyEmailChangeReturn<Options>> => {
        const defaultPayload = createRedirectErrorPayload({})
        try {
            const redirectTo = ctx.getSafeRedirect(options)
            const csrfToken = await getCSRFToken(ctx)
            const response = await ctx.client.get("/email/change/verify", {
                searchParams: { token: options.payload.token, ...(redirectTo ? { redirectTo } : {}), redirect: false },
                headers: { "X-CSRF-Token": csrfToken },
            })
            const payload = await parseJsonResponse(response, defaultPayload)
            return await redirectIfConfigured<VerifyEmailChangeReturn<Options>>(ctx, options, payload)
        } catch (error) {
            console.error("Error verifying email change:", error)
            return defaultPayload as unknown as VerifyEmailChangeReturn<Options>
        }
    }
}
