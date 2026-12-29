import { toAPIResponse } from "@/shared/utils/to-api-response.ts"
import { createValidation } from "@/shared/utils/create-validation.ts"
import { getAuraAuthHeaders, secureApiHeaders } from "@/shared/http/headers.ts"
import { errorToLogMessage, handleApiError } from "@/shared/utils/handle-messages.ts"
import { getRedirectResponse } from "@/shared/utils/get-redirect-response.ts"
import type { ChangePasswordAPI, ChangePasswordAPIReturn } from "@/@types/api.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"

export const changePassword = (ctx: RouterGlobalContext<any, any>): ChangePasswordAPI => {
    return async (options) => {
        const { logger, session } = ctx
        const headers = new Headers(secureApiHeaders)
        try {
            const { request, rateLimit, userId } = await createValidation(ctx, options)
                .buildRequest("/password/change")
                .verifyRateLimit("changePassword")
                .verifySession()
                .verifyUserStatus()
                .verifyCSRFToken()
                .execute()

            if (rateLimit) {
                return rateLimit
            }

            await session.strategy.changePassword({
                userId: userId!,
                currentPassword: options.payload.currentPassword,
                newPassword: options.payload.newPassword,
            })

            const { redirect, redirectURL, status } = await getRedirectResponse({
                ctx,
                options,
                request,
                headers,
            })

            return toAPIResponse<ChangePasswordAPIReturn>({
                success: true,
                redirect,
                redirectURL,
                headers,
                status,
            })
        } catch (error) {
            errorToLogMessage(error, "CHANGE_PASSWORD_ERROR", logger)
            const { errors, statusCode } = handleApiError(
                error,
                "CHANGE_PASSWORD_ERROR",
                "An error occurred while changing the password."
            )
            const outHeaders = getAuraAuthHeaders(error, headers)

            return toAPIResponse<ChangePasswordAPIReturn>({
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
