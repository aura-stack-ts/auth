import { toAPIResponse } from "@/shared/utils/to-api-response.ts"
import { errorToLogMessage, handleApiError } from "@/shared/utils/handle-messages.ts"
import { createValidation } from "@/shared/utils/create-validation.ts"
import { getAuraAuthHeaders, getInitialHeaders, secureApiHeaders } from "@/shared/http/headers.ts"
import type { GetProviderTokensAPI, GetProviderTokensAPIReturn } from "@/@types/api.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"

export const getProviderTokens = (ctx: RouterGlobalContext<any, any>): GetProviderTokensAPI => {
    return async (oauthId, options) => {
        try {
            const { rateLimit, provider, rawSession, cookieStore } = await createValidation(ctx, options)
                .verifyOAuthProvider(oauthId)
                .buildRequest(`/providers/${oauthId}/tokens`)
                .verifyRateLimit("getProviderTokens")
                .verifySession()
                .verifyUserStatus()
                .execute()

            if (rateLimit) {
                return rateLimit as unknown as GetProviderTokensAPIReturn
            }
            const { tokens, headers } = await ctx.session.strategy.getProviderTokens({
                oauthId,
                provider,
                rawSession,
                cookieStore,
                headers: getInitialHeaders(options?.request, options?.headers),
            })
            return toAPIResponse<GetProviderTokensAPIReturn>({
                success: true,
                tokens,
                headers,
            })
        } catch (error) {
            errorToLogMessage(error, "GET_PROVIDER_TOKENS_ERROR", ctx.logger)
            const { errors, statusCode } = handleApiError(error, "PROVIDER_TOKENS_ERROR", "Failed to get provider tokens")

            const headers = getAuraAuthHeaders(error, new Headers(secureApiHeaders))
            return toAPIResponse<GetProviderTokensAPIReturn>({
                success: false,
                tokens: null,
                error: errors,
                headers,
                status: statusCode,
            })
        }
    }
}
