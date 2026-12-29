import { toAPIResponse } from "@/shared/utils/to-api-response.ts"
import { getAuraAuthHeaders, secureApiHeaders } from "@/shared/http/headers.ts"
import { createValidation } from "@/shared/utils/create-validation.ts"
import { errorToLogMessage, handleApiError } from "@/shared/utils/handle-messages.ts"
import { getRedirectResponse } from "@/shared/utils/get-redirect-response.ts"
import type { CancelEmailChangeAPI, CancelEmailChangeAPIReturn } from "@/@types/api.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"

export const cancelEmailChange = (ctx: RouterGlobalContext<any, any>): CancelEmailChangeAPI => {
    return async (options) => {
        const { logger, session } = ctx
        const headers = new Headers(secureApiHeaders)
        try {
            const validation = createValidation(ctx, options)
                .buildRequest("/email/change/cancel")
                .verifyRateLimit("cancelEmailChange")

            let resolvedRequest: Request

            if (options.payload?.token) {
                const { request, rateLimit } = await validation.execute()
                resolvedRequest = options.request ?? request

                if (rateLimit) {
                    return rateLimit
                }

                await session.strategy.cancelEmailChange({
                    token: options.payload.token,
                    userId: undefined,
                })
            } else {
                const { request, rateLimit, userId } = await validation.verifyCSRFToken().verifySession().execute()
                resolvedRequest = options.request ?? request

                if (rateLimit) {
                    return rateLimit
                }

                await session.strategy.cancelEmailChange({
                    token: undefined,
                    userId: userId!,
                })
            }

            const { redirect, redirectURL, status } = await getRedirectResponse({
                ctx,
                options,
                headers,
                request: resolvedRequest,
            })

            return toAPIResponse<CancelEmailChangeAPIReturn>({
                success: true,
                headers,
                status,
                redirect,
                redirectURL,
            })
        } catch (error) {
            errorToLogMessage(error, "CANCEL_EMAIL_CHANGE_ERROR", logger)
            const { errors, statusCode } = handleApiError(
                error,
                "CANCEL_EMAIL_CHANGE_ERROR",
                "An error occurred while canceling the email change."
            )
            const outHeaders = getAuraAuthHeaders(error, headers)
            return toAPIResponse<CancelEmailChangeAPIReturn>({
                success: false,
                status: statusCode,
                error: errors,
                headers: outHeaders,
                redirect: false,
                redirectURL: null,
            })
        }
    }
}
