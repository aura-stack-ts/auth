import { getCSRFToken } from "@/client/get-csrf-token.ts"
import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { CancelEmailChangeOptions, CancelEmailChangeReturn } from "@/@types/index.ts"

export const cancelEmailChange = (ctx: ClientContext) => {
    return async <Options extends CancelEmailChangeOptions>(options?: Options): Promise<CancelEmailChangeReturn<Options>> => {
        const defaultPayload = createRedirectErrorPayload({})
        try {
            const redirectTo = ctx.getSafeRedirect(options)
            const token = options?.payload?.token
            const csrfToken = token ? undefined : await getCSRFToken(ctx)
            const response = await ctx.client.get("/email/change/cancel", {
                searchParams: { token, ...(redirectTo ? { redirectTo } : {}), redirect: false },
                ...(csrfToken ? { headers: { "X-CSRF-Token": csrfToken } } : {}),
            })
            const payload = await parseJsonResponse(response, defaultPayload)
            return await redirectIfConfigured<CancelEmailChangeReturn<Options>>(ctx, options, payload)
        } catch (error) {
            console.error("Error cancelling email change:", error)
            return defaultPayload as unknown as CancelEmailChangeReturn<Options>
        }
    }
}
