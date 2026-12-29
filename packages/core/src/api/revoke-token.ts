import { toAPIResponse } from "@/shared/utils/to-api-response.ts"
import { errorToLogMessage, handleApiError } from "@/shared/utils/handle-messages.ts"
import { createValidation } from "@/shared/utils/create-validation.ts"
import { getAuraAuthHeaders, getInitialHeaders, secureApiHeaders } from "@/shared/http/headers.ts"
import type { RevokeTokenAPI, RevokeTokenAPIReturn } from "@/@types/api.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"

export const revokeToken = (ctx: RouterGlobalContext<any, any>, internal?: { disconnect?: boolean }): RevokeTokenAPI => {
    return async (oauthId, options = {}) => {
        const initHeaders = new Headers(secureApiHeaders)
        try {
            const { provider, rateLimit, rawSession, cookieStore } = await createValidation(ctx, options)
                .verifyOAuthProvider(oauthId)
                .buildRequest(`/providers/${oauthId}/tokens/revoke`)
                .verifyRateLimit("revokeToken")
                .verifySession()
                .verifyCSRFToken()
                .execute()

            if (rateLimit) {
                return rateLimit
            }

            const { headers } = await ctx.session.strategy.revokeToken({
                oauthId,
                provider,
                cookieStore,
                disconnect: internal?.disconnect ?? false,
                headers: getInitialHeaders(options.request, options.headers),
                rawSession,
            })
            return toAPIResponse<RevokeTokenAPIReturn>({ success: true, headers })
        } catch (error) {
            errorToLogMessage(error, "REVOKE_TOKEN_ERROR", ctx.logger)
            const { errors, statusCode } = handleApiError(
                error,
                "UNKNOWN_REVOKE_TOKEN_ERROR",
                "Failed to revoke token for the OAuth provider"
            )
            const headers = getAuraAuthHeaders(error, initHeaders)
            return toAPIResponse<RevokeTokenAPIReturn>({
                success: false,
                error: errors,
                headers,
                status: statusCode,
            })
        }
    }
}
