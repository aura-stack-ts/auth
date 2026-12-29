import { toAPIResponse } from "@/shared/utils/to-api-response.ts"
import { errorToLogMessage, handleApiError } from "@/shared/utils/handle-messages.ts"
import { createValidation } from "@/shared/utils/create-validation.ts"
import { getAuraAuthHeaders, getInitialHeaders, secureApiHeaders } from "@/shared/http/headers.ts"
import type { ProviderConnectedAPI, ProviderConnectedAPIReturn } from "@/@types/api.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"

export const isProviderConnected = (ctx: RouterGlobalContext<any, any>): ProviderConnectedAPI => {
    return async (oauthId, options = {}) => {
        const headers = new Headers(secureApiHeaders)
        try {
            const { rateLimit, rawSession, cookieStore } = await createValidation(ctx, options)
                .verifyOAuthProvider(oauthId)
                .buildRequest(`/providers/${oauthId}`)
                .verifyRateLimit("isProviderConnected")
                .verifySession()
                .execute()

            if (rateLimit) {
                return rateLimit
            }

            const connected = await ctx.session.strategy.isProviderConnected({
                oauthId,
                cookieStore,
                headers: getInitialHeaders(options.request, options.headers),
                rawSession,
            })
            ctx.logger?.("OAUTH_ACCESS_TOKEN_RESOLVED", {
                provider: oauthId,
                connected,
            })

            return toAPIResponse<ProviderConnectedAPIReturn>({
                success: true,
                connected,
                headers,
            })
        } catch (error) {
            errorToLogMessage(error, "OAUTH_PROVIDER_CONNECTED_ERROR", ctx.logger)
            const { errors, statusCode } = handleApiError(error, "OAUTH_PROVIDER_CONNECTED_ERROR", "Provider connected error.")

            const outHeaders = getAuraAuthHeaders(error, headers)
            return toAPIResponse<ProviderConnectedAPIReturn>({
                success: false,
                connected: false,
                error: errors,
                headers: outHeaders,
                status: statusCode,
            })
        }
    }
}
