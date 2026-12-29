import { getCSRFToken } from "@/client/get-csrf-token.ts"
import { createErrorPayload, parseJsonResponse } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { GetProviderTokensClient } from "@/@types/index.ts"

export const getProviderTokens = (ctx: ClientContext): GetProviderTokensClient => {
    return async (oauth) => {
        const defaultPayload = createErrorPayload({ tokens: null })
        try {
            const csrfToken = await getCSRFToken(ctx)
            const response = await ctx.client.get("/providers/:oauth/tokens", {
                params: { oauth },
                headers: { "X-CSRF-Token": csrfToken },
            })
            const payload = await parseJsonResponse(response, defaultPayload)
            return payload as any
        } catch (error) {
            console.error("Error getting provider tokens:", error)
            return defaultPayload
        }
    }
}
