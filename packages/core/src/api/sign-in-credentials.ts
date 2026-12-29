import { HeadersBuilder } from "@aura-stack/router"
import { AuraAuthError } from "@/shared/errors/aura-error.ts"
import { errorToLogMessage, handleApiError } from "@/shared/utils/handle-messages.ts"
import { toAPIResponse } from "@/shared/utils/to-api-response.ts"
import { createCSRF, hashPassword, verifyPassword } from "@/exports/crypto.ts"
import { getAuraAuthHeaders, secureApiHeaders } from "@/shared/http/headers.ts"
import { getRedirectResponse } from "@/shared/utils/get-redirect-response.ts"
import { createValidation } from "@/shared/utils/create-validation.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"
import type { SignInCredentialsAPI, SignInCredentialsAPIReturn } from "@/@types/api.ts"

export const signInCredentials = (ctx: RouterGlobalContext<any, any>): SignInCredentialsAPI => {
    return async (options) => {
        const { credentials, logger, session: sessionConfig } = ctx
        const headers = new Headers(secureApiHeaders)
        try {
            const { request, rateLimit, cookieStore } = await createValidation(ctx, options)
                .buildRequest("/signIn/credentials")
                .verifyRateLimit("signInCredentials")
                .verifyCSRFToken(true)
                .execute()

            if (rateLimit) {
                return rateLimit
            }

            let session: Record<string, unknown> = {}
            try {
                session = await credentials?.authorize({
                    credentials: options.payload,
                    deriveSecret: credentials?.hash ?? hashPassword,
                    verifySecret: credentials?.verify ?? verifyPassword,
                })
            } catch {
                throw new AuraAuthError({ code: "AUTHORIZE_FAILED" })
            }
            if (!session) {
                throw new AuraAuthError({ code: "AUTH_CREDENTIALS_INVALID" })
            }
            const sessionToken = await sessionConfig.strategy.signInCredentials({
                request,
                payload: session,
                cookieStore,
            })
            const csrfToken = await createCSRF(ctx.jose.instance)
            logger("CREDENTIALS_SIGN_IN_SUCCESS")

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
            return toAPIResponse<SignInCredentialsAPIReturn>({
                success: true,
                headers: toHeaders,
                redirect,
                redirectURL,
                status,
            })
        } catch (error) {
            const outHeaders = getAuraAuthHeaders(error, headers)
            errorToLogMessage(error, "SIGN_IN_CREDENTIALS_ERROR", ctx.logger)
            const { errors, statusCode } = handleApiError(
                error,
                "CREDENTIALS_SIGN_IN_ERROR",
                "An error occurred during credentials sign-in.",
                401
            )
            return toAPIResponse<SignInCredentialsAPIReturn>({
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
