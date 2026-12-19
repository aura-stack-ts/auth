import { getCSRFToken } from "@/client/get-csrf-token.ts"
import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { ChangeEmailOptions, ChangeEmailReturn } from "@/@types/index.ts"

export const changeEmail = (ctx: ClientContext) => {
    return async <Options extends ChangeEmailOptions>(options: Options): Promise<ChangeEmailReturn<Options>> => {
        const defaultPayload = createRedirectErrorPayload({})
        try {
            const redirectTo = ctx.getSafeRedirect(options)
            const csrfToken = await getCSRFToken(ctx)
            const response = await ctx.client.post("/email/change", {
                body: options.payload,
                searchParams: { ...(redirectTo ? { redirectTo } : {}), redirect: false },
                headers: { "X-CSRF-Token": csrfToken },
            })
            const payload = await parseJsonResponse(response, defaultPayload)
            return await redirectIfConfigured<ChangeEmailReturn<Options>>(ctx, options, payload)
        } catch (error) {
            console.error("Error during change email:", error)
            return defaultPayload as unknown as ChangeEmailReturn<Options>
        }
    }
}
