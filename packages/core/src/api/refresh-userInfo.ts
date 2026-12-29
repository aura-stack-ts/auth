import { AuraAuthError } from "@/shared/errors/aura-error.ts"
import { getUserInfo } from "@/shared/oauth2/get-user-info.ts"
import { getProviderTokens } from "@/api/get-provider-tokens.ts"
import { toAPIResponse } from "@/shared/utils/to-api-response.ts"
import { errorToLogMessage, handleApiError } from "@/shared/utils/handle-messages.ts"
import { createValidation } from "@/shared/utils/create-validation.ts"
import { getAuraAuthHeaders, getInitialHeaders, secureApiHeaders } from "@/shared/http/headers.ts"
import type { RefreshUserInfoAPI, RefreshUserInfoAPIReturn } from "@/@types/api.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"
import type { User } from "@/@types/index.ts"

export const refreshUserInfo = <DefaultUser extends User = User>(
    ctx: RouterGlobalContext<any, any>
): RefreshUserInfoAPI<DefaultUser> => {
    return async (oauth, options = {}) => {
        const initHeaders = new Headers(secureApiHeaders)
        try {
            const { request, provider, rateLimit, rawSession, sessionToken, cookieStore } = await createValidation(ctx, options)
                .verifyOAuthProvider(oauth)
                .buildRequest(`/providers/${oauth}/user/refresh`)
                .verifyRateLimit("refreshUserInfo")
                .verifySession()
                .verifyUserStatus()
                .verifyCSRFToken()
                .execute()

            if (rateLimit) {
                return rateLimit as RefreshUserInfoAPIReturn<DefaultUser>
            }

            const { success, tokens } = await getProviderTokens(ctx)(oauth, {
                request,
                headers: getInitialHeaders(options.request, options.headers),
            })
            if (!success) {
                throw new AuraAuthError({ code: "INVALID_ACCESS_TOKEN_RETRIEVING_REFRESH_USER_INFO" })
            }

            const expiresIn = tokens?.expiresAt
                ? Math.max(0, Math.floor(tokens.expiresAt - Math.floor(Date.now() / 1000)))
                : undefined

            const userInfo = await getUserInfo(
                provider!,
                {
                    access_token: tokens.accessToken,
                    expires_in: expiresIn,
                    refresh_token: tokens?.refreshToken,
                    id_token: tokens?.idToken,
                    scope: tokens?.scopes?.join(" "),
                    token_type: tokens?.tokenType,
                },
                ctx.logger
            )

            ctx.logger?.("OAUTH_USERINFO_SUCCESS", {
                provider: oauth,
                userId: userInfo.sub,
            })

            const { session, headers } = await ctx.session.strategy.refreshUserInfo({
                rawSession,
                sessionToken,
                user: userInfo,
                cookieStore,
            })
            return toAPIResponse<RefreshUserInfoAPIReturn<DefaultUser>>({
                success: !!session,
                headers,
                session: session,
            })
        } catch (error) {
            errorToLogMessage(error, "REFRESH_USER_INFO_ERROR", ctx.logger)
            const { errors, statusCode } = handleApiError(
                error,
                "UNKNOWN_REFRESH_USER_INFO_ERROR",
                "Failed to refresh user information from the OAuth provider"
            )

            const headers = getAuraAuthHeaders(error, initHeaders)
            return toAPIResponse<RefreshUserInfoAPIReturn<DefaultUser>>({
                success: false,
                headers,
                error: errors,
                session: null,
                status: statusCode,
            })
        }
    }
}
