import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { ForgotPasswordOptions, ForgotPasswordReturn } from "@/@types/index.ts"

export const forgotPassword = (ctx: ClientContext) => {
    return async <Options extends ForgotPasswordOptions>(
        email: string,
        options?: Options
    ): Promise<ForgotPasswordReturn<Options>> => {
        const defaultPayload = createRedirectErrorPayload({})
        try {
            const redirectTo = ctx.getSafeRedirect(options)
            const response = await ctx.client.post("/password/forgot", {
                body: { email },
                searchParams: { ...(redirectTo ? { redirectTo } : {}), redirect: false },
            })
            const payload = await parseJsonResponse(response, defaultPayload)
            return await redirectIfConfigured<ForgotPasswordReturn<Options>>(ctx, options, payload)
        } catch (error) {
            console.error("Error during forgot password:", error)
            return defaultPayload as unknown as ForgotPasswordReturn<Options>
        }
    }
}
