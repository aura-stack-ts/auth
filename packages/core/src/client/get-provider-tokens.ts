import { getCSRFToken } from "@/client/get-csrf-token.ts"
import { createErrorPayload, parseJsonResponse } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { BuiltInOAuthProvider, GetProviderTokensReturn, LiteralUnion } from "@/@types/index.ts"

export const getProviderTokens = (ctx: ClientContext) => {
    return async (oauth: LiteralUnion<BuiltInOAuthProvider>): Promise<GetProviderTokensReturn> => {
        const defaultPayload = createErrorPayload({ tokens: null })
        try {
            const csrfToken = await getCSRFToken(ctx)
            const response = await ctx.client.get("/providers/:oauth/tokens", {
                params: { oauth },
                headers: { "X-CSRF-Token": csrfToken },
            })
            return await parseJsonResponse<GetProviderTokensReturn>(response, defaultPayload)
        } catch (error) {
            console.error("Error getting provider tokens:", error)
            return defaultPayload as unknown as GetProviderTokensReturn
        }
    }
}
