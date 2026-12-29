import { toAPIResponse } from "@/shared/utils/to-api-response.ts"
import { createValidation } from "@/shared/utils/create-validation.ts"
import { getAuraAuthHeaders, secureApiHeaders } from "@/shared/http/headers.ts"
import { errorToLogMessage, handleApiError } from "@/shared/utils/handle-messages.ts"
import { getRedirectResponse } from "@/shared/utils/get-redirect-response.ts"
import type { ForgotPasswordAPI, ForgotPasswordAPIReturn } from "@/@types/api.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"

export const forgotPassword = (ctx: RouterGlobalContext<any, any>): ForgotPasswordAPI => {
    return async (email, options = {}) => {
        const headers = new Headers(secureApiHeaders)
        try {
            const { request, rateLimit, origin } = await createValidation(ctx, options)
                .buildRequest("/password/forgot")
                .verifyRateLimit("forgotPassword")
                .execute()

            if (rateLimit) {
                return rateLimit as ForgotPasswordAPIReturn
            }
            const { token, url } = await ctx.session.strategy.forgotPassword({ email, origin })
            await ctx.passwordReset?.sendPasswordResetEmail?.({ email, token, url })

            const { redirect, redirectURL, status } = await getRedirectResponse({
                ctx,
                options,
                headers,
                request,
            })

            return toAPIResponse<ForgotPasswordAPIReturn>({
                success: true,
                redirect,
                redirectURL,
                headers,
                status,
            })
        } catch (error) {
            errorToLogMessage(error, "FORGOT_PASSWORD_ERROR", ctx.logger)
            const { errors, statusCode } = handleApiError(
                error,
                "FORGOT_PASSWORD_ERROR",
                "An error occurred while processing the forgot password request."
            )
            const outHeaders = getAuraAuthHeaders(error, headers)

            return toAPIResponse<ForgotPasswordAPIReturn>({
                success: false,
                error: errors,
                redirect: false,
                redirectURL: null,
                headers: outHeaders,
                status: statusCode,
            })
        }
    }
}
