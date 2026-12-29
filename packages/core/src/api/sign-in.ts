import { toAPIResponse } from "@/shared/utils/to-api-response.ts"
import { createSignInURL } from "@/shared/oauth2/authorization-url.ts"
import { createValidation } from "@/shared/utils/create-validation.ts"
import { getAuraAuthHeaders, secureApiHeaders } from "@/shared/http/headers.ts"
import { errorToLogMessage, handleApiError } from "@/shared/utils/handle-messages.ts"
import type { SignInAPI } from "@/@types/index.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"

/**
 * Initiates the sign-in flow on the server. Called when the client invokes the `signIn` API function.
 */
export const signIn = (ctx: RouterGlobalContext<any, any>): SignInAPI => {
    return async (oauthId, options) => {
        const initHeaders = new Headers(secureApiHeaders)
        try {
            const { request, rateLimit, provider, cookieStore } = await createValidation(ctx, options)
                .verifyOAuthProvider(oauthId)
                .buildRequest(`/signIn/${oauthId}`)
                .verifyRateLimit("signIn")
                .execute()

            if (rateLimit) {
                return rateLimit
            }

            if (options?.redirect === false) {
                ctx.logger("SIGN_IN_INITIATED", {
                    oauth_provider: oauthId,
                })
                const signInURL = await createSignInURL({
                    ctx,
                    request,
                    oauth: oauthId,
                    redirectTo: options?.redirectTo,
                })
                return toAPIResponse({
                    success: true,
                    redirect: false,
                    signInURL,
                    headers: initHeaders,
                })
            }

            const { success, signInURL, headers } = await ctx.session.strategy.signIn({
                oauthId,
                provider,
                request,
                redirectTo: options?.redirectTo,
                cookieStore,
                headers: initHeaders,
            })

            return toAPIResponse<ReturnType<SignInAPI>>({
                success,
                redirect: true,
                signInURL,
                headers,
                status: 302,
            })
        } catch (error) {
            errorToLogMessage(error, "AUTH_SIGN_IN_FAILED", ctx.logger)
            const { errors } = handleApiError(error, "AUTH_SIGN_IN_FAILED", "An error occurred during the sign-in process.")
            const headers = getAuraAuthHeaders(error, initHeaders)

            return toAPIResponse<ReturnType<SignInAPI>>({
                success: false,
                redirect: false,
                signInURL: null,
                error: errors,
                headers,
                status: 500,
            })
        }
    }
}
