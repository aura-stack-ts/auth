import { toAPIResponse } from "@/shared/utils/to-api-response.ts"
import { getAuraAuthHeaders, secureApiHeaders } from "@/shared/http/headers.ts"
import { createValidation } from "@/shared/utils/create-validation.ts"
import { errorToLogMessage, handleApiError } from "@/shared/utils/handle-messages.ts"
import { getRedirectResponse } from "@/shared/utils/get-redirect-response.ts"
import type { ResetPasswordAPI, ResetPasswordAPIReturn } from "@/@types/api.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"

export const resetPassword = (ctx: RouterGlobalContext<any, any>): ResetPasswordAPI => {
    return async (options) => {
        const headers = new Headers(secureApiHeaders)
        try {
            const { request, rateLimit } = await createValidation(ctx, options)
                .buildRequest("/password/reset")
                .verifyRateLimit("resetPassword")
                .execute()

            if (rateLimit) {
                return rateLimit
            }

            await ctx.session.strategy.resetPassword(options.payload)

            const { redirect, redirectURL, status } = await getRedirectResponse({
                ctx,
                options,
                request,
                headers,
            })

            return toAPIResponse<ResetPasswordAPIReturn>({
                success: true,
                redirect,
                redirectURL,
                headers,
                status,
            })
        } catch (error) {
            errorToLogMessage(error, "RESET_PASSWORD_ERROR", ctx.logger)
            const { errors, statusCode } = handleApiError(
                error,
                "RESET_PASSWORD_ERROR",
                "An error occurred while resetting the password."
            )

            const outHeaders = getAuraAuthHeaders(error, headers)
            return toAPIResponse<ResetPasswordAPIReturn>({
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
