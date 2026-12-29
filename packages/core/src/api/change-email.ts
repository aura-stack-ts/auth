import { AuraAuthError } from "@/shared/errors/aura-error.ts"
import { toAPIResponse } from "@/shared/utils/to-api-response.ts"
import { createValidation } from "@/shared/utils/create-validation.ts"
import { getRedirectResponse } from "@/shared/utils/get-redirect-response.ts"
import { getAuraAuthHeaders, secureApiHeaders } from "@/shared/http/headers.ts"
import { errorToLogMessage, handleApiError } from "@/shared/utils/handle-messages.ts"
import type { ChangeEmailAPI, ChangeEmailAPIReturn } from "@/@types/api.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"

export const changeEmail = (ctx: RouterGlobalContext<any, any>): ChangeEmailAPI => {
    return async (options) => {
        const { logger, session, emailChange } = ctx
        if (!emailChange?.sendEmailChangeVerification) {
            throw new AuraAuthError({ code: "CHANGE_EMAIL_NOT_IMPLEMENTED" })
        }
        const headers = new Headers(secureApiHeaders)
        try {
            const { request, rateLimit, userId, origin } = await createValidation(ctx, options)
                .buildRequest("/email/change")
                .verifyRateLimit("changeEmail")
                .verifySession()
                .verifyUserStatus("SILENT_USER_NOT_FOUND")
                .verifyCSRFToken()
                .execute()

            if (rateLimit) {
                return rateLimit
            }
            const { email, confirmToken, confirmURL, cancelToken, cancelURL } = await session.strategy.changeEmail({
                origin,
                userId: userId!,
                currentPassword: options.payload.currentPassword,
                newEmail: options.payload.newEmail,
            })
            await emailChange.sendEmailChangeVerification({
                email,
                newEmail: options.payload.newEmail,
                confirmToken,
                confirmURL,
                cancelToken,
                cancelURL,
            })

            const { redirect, redirectURL, status } = await getRedirectResponse({
                ctx,
                options,
                headers,
                request,
            })

            return toAPIResponse<ChangeEmailAPIReturn>({
                success: true,
                headers,
                redirect,
                redirectURL,
                status,
            })
        } catch (error) {
            errorToLogMessage(error, "CHANGE_EMAIL_ERROR", logger)
            const { errors, statusCode } = handleApiError(
                error,
                "CHANGE_EMAIL_ERROR",
                "An error occurred while changing the email address."
            )
            const outHeaders = getAuraAuthHeaders(error, headers)
            return toAPIResponse<ChangeEmailAPIReturn>({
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
