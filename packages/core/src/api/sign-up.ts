import { HeadersBuilder } from "@aura-stack/router"
import { createCSRF } from "@/exports/crypto.ts"
import { AuraAuthError } from "@/shared/errors/aura-error.ts"
import { toAPIResponse } from "@/shared/utils/to-api-response.ts"
import { getAuraAuthHeaders, secureApiHeaders } from "@/shared/http/headers.ts"
import { createValidation } from "@/shared/utils/create-validation.ts"
import { errorToLogMessage, handleApiError } from "@/shared/utils/handle-messages.ts"
import { getRedirectResponse } from "@/shared/utils/get-redirect-response.ts"
import type { SignUpAPI, SignUpAPIReturn } from "@/@types/api.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"

export const signUp = <SignUpPayload extends Record<string, any> = Record<string, any>>(
    ctx: RouterGlobalContext<any, any>
): SignUpAPI<SignUpPayload> => {
    return async (options) => {
        const { signUp, session, logger } = ctx
        const headers = new Headers(secureApiHeaders)
        try {
            const { request, rateLimit, cookieStore } = await createValidation(ctx, options)
                .buildRequest("/signUp")
                .verifyRateLimit("signUp")
                .verifyCSRFToken(true)
                .execute()

            if (rateLimit) {
                return rateLimit as SignUpAPIReturn
            }

            const user = await signUp?.onCreateUser({
                payload: options.payload,
            })
            if (!user) {
                throw new AuraAuthError({ code: "USER_CREATION_FAILED" })
            }

            const sessionToken = await session.strategy.signUp({
                request,
                payload: user,
            })
            const csrfToken = await createCSRF(ctx.jose.instance)
            logger("SIGN_UP_SUCCESS")

            const builder = new HeadersBuilder(headers)
                .setCookie(cookieStore.csrfToken.name, csrfToken, cookieStore.csrfToken.attributes)
                .setCookie(cookieStore.sessionToken.name, sessionToken, cookieStore.sessionToken.attributes)

            const { redirect, redirectURL, status } = await getRedirectResponse({
                ctx,
                options,
                request,
                headers: builder,
            })

            const toHeaders = builder.toHeaders()
            return toAPIResponse<SignUpAPIReturn>({
                success: true,
                redirect,
                redirectURL,
                headers: toHeaders,
                status,
            })
        } catch (error) {
            errorToLogMessage(error, "SIGN_UP_ERROR", logger)
            const { errors, statusCode } = handleApiError(error, "SIGN_UP_ERROR", "An error occurred during sign-up.")

            const outHeaders = getAuraAuthHeaders(error, headers)
            return toAPIResponse<SignUpAPIReturn>({
                success: false,
                error: errors,
                headers: outHeaders,
                redirect: false,
                redirectURL: null,
                status: statusCode,
            })
        }
    }
}
