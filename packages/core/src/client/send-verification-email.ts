import { getCSRFToken } from "@/client/get-csrf-token.ts"
import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { SendVerificationEmailOptions, SendVerificationEmailReturn } from "@/@types/index.ts"

export const sendVerificationEmail = (ctx: ClientContext) => {
    return async <Options extends SendVerificationEmailOptions>(
        email: string,
        options?: Options
    ): Promise<SendVerificationEmailReturn<Options>> => {
        const defaultPayload = createRedirectErrorPayload({})
        try {
            const redirectTo = ctx.getSafeRedirect(options)
            const csrfToken = await getCSRFToken(ctx)
            const response = await ctx.client.post("/emailVerification/send", {
                body: { email },
                searchParams: { ...(redirectTo ? { redirectTo } : {}), redirect: false },
                headers: { "X-CSRF-Token": csrfToken },
            })
            const payload = await parseJsonResponse(response, defaultPayload)
            return await redirectIfConfigured<SendVerificationEmailReturn<Options>>(ctx, options, payload)
        } catch (error) {
            console.error("Error sending verification email:", error)
            return defaultPayload as unknown as SendVerificationEmailReturn<Options>
        }
    }
}
