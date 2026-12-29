import { toAPIResponse } from "@/shared/utils/to-api-response.ts"
import { getAuraAuthHeaders, secureApiHeaders } from "@/shared/http/headers.ts"
import { createValidation } from "@/shared/utils/create-validation.ts"
import { errorToLogMessage, handleApiError } from "@/shared/utils/handle-messages.ts"
import { getRedirectResponse } from "@/shared/utils/get-redirect-response.ts"
import type { SignOutAPI, SignOutAPIReturn } from "@/@types/api.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"

export const signOut = (ctx: RouterGlobalContext<any, any>): SignOutAPI => {
    return async (options) => {
        const initHeaders = new Headers(secureApiHeaders)
        try {
            const { request, rateLimit, rawSession, cookieStore } = await createValidation(ctx, options)
                .buildRequest("/signOut")
                .verifyRateLimit("signOut")
                .verifySession()
                .verifyCSRFToken()
                .execute()

            if (rateLimit) {
                return rateLimit
            }

            const { headers } = await ctx.session.strategy.destroySession({
                rawSession,
                cookieStore,
                headers: initHeaders,
            })

            const { redirect, redirectURL, status } = await getRedirectResponse({
                ctx,
                options,
                request,
                headers,
                status: 202,
            })

            return toAPIResponse<SignOutAPIReturn>({
                success: true,
                headers,
                redirect,
                redirectURL,
                status,
            })
        } catch (error) {
            errorToLogMessage(error, "SIGN_OUT_FAILED", ctx.logger)
            const { errors, statusCode } = handleApiError(error, "SIGN_OUT_FAILED", "Failed to sign-out session")
            const headers = getAuraAuthHeaders(error, initHeaders)
            return toAPIResponse<SignOutAPIReturn>({
                success: false,
                headers,
                redirect: false,
                redirectURL: null,
                error: errors,
                status: statusCode,
            })
        }
    }
}
