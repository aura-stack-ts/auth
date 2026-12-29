import { toAPIResponse } from "@/shared/utils/to-api-response.ts"
import { getAuraAuthHeaders, secureApiHeaders } from "@/shared/http/headers.ts"
import { createValidation } from "@/shared/utils/create-validation.ts"
import { errorToLogMessage, handleApiError } from "@/shared/utils/handle-messages.ts"
import { getRedirectResponse } from "@/shared/utils/get-redirect-response.ts"
import type { VerifyEmailAPI, VerifyEmailAPIReturn } from "@/@types/api.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"

export const verifyEmail = (ctx: RouterGlobalContext<any, any>): VerifyEmailAPI => {
    return async (token, options = {}) => {
        const { logger, session } = ctx
        const headers = new Headers(secureApiHeaders)
        try {
            const { request, rateLimit } = await createValidation(ctx, options)
                .buildRequest("/verifyEmail")
                .verifyRateLimit("verifyEmail")
                .execute()
            if (rateLimit) {
                return rateLimit as VerifyEmailAPIReturn
            }

            await session.strategy.verifyEmail({ token })

            const { redirect, redirectURL, status } = await getRedirectResponse({
                ctx,
                options,
                request,
                headers,
            })

            return toAPIResponse<VerifyEmailAPIReturn>({
                success: true,
                redirect,
                redirectURL,
                headers,
                status,
            })
        } catch (error) {
            errorToLogMessage(error, "VERIFY_EMAIL_ERROR", logger)
            const { errors, statusCode } = handleApiError(
                error,
                "VERIFY_EMAIL_ERROR",
                "An error occurred while verifying the email."
            )

            const outHeaders = getAuraAuthHeaders(error, headers)
            return toAPIResponse<VerifyEmailAPIReturn>({
                success: false,
                redirect: false,
                redirectURL: null,
                error: errors,
                headers: outHeaders,
                status: statusCode,
            })
        }
    }
}
