import { HeadersBuilder } from "@aura-stack/router"
import { createCSRF } from "@/exports/crypto.ts"
import { toAPIResponse } from "@/shared/utils/to-api-response.ts"
import { getAuraAuthHeaders, secureApiHeaders } from "@/shared/http/headers.ts"
import { createValidation } from "@/shared/utils/create-validation.ts"
import { errorToLogMessage, handleApiError } from "@/shared/utils/handle-messages.ts"
import { getRedirectResponse } from "@/shared/utils/get-redirect-response.ts"
import type { VerifyMagicLinkAPI, VerifyMagicLinkAPIReturn } from "@/@types/api.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"

export const verifyMagicLink = (ctx: RouterGlobalContext<any, any>): VerifyMagicLinkAPI => {
    return async (token, options = {}) => {
        const { logger, session } = ctx
        const headers = new Headers(secureApiHeaders)
        try {
            const { request, rateLimit, cookieStore } = await createValidation(ctx, options)
                .buildRequest("/signIn/magicLink/verify")
                .verifyRateLimit("verifyMagicLink")
                .execute()
            if (rateLimit) {
                return rateLimit
            }

            const { sessionToken } = await session.strategy.verifyMagicLink({ token, request })
            logger("VERIFY_MAGIC_LINK_SUCCESS")

            const csrfToken = await createCSRF(ctx.jose.instance)
            const builder = new HeadersBuilder(headers)
                .setCookie(cookieStore.csrfToken.name, csrfToken, cookieStore.csrfToken.attributes)
                .setCookie(cookieStore.sessionToken.name, sessionToken, cookieStore.sessionToken.attributes)

            const { redirect, redirectURL, status } = await getRedirectResponse({
                ctx,
                options,
                request,
                headers: builder,
            })
            return toAPIResponse<VerifyMagicLinkAPIReturn>({
                success: true,
                redirect,
                redirectURL,
                headers: builder.toHeaders(),
                status,
            })
        } catch (error) {
            errorToLogMessage(error, "VERIFY_MAGIC_LINK_ERROR", logger)
            const { errors, statusCode } = handleApiError(
                error,
                "VERIFY_MAGIC_LINK_ERROR",
                "An error occurred while verifying the magic link."
            )

            const outHeaders = getAuraAuthHeaders(error, headers)
            return toAPIResponse<VerifyMagicLinkAPIReturn>({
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
