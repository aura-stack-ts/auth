import { createEndpoint, createEndpointConfig } from "@aura-stack/router"
import { verifyEmailChange } from "@/api/verify-email-change.ts"
import { VerifyEmailChangeResponseSchema, VerifyEmailChangeSearchParamsSchema } from "@/shared/schemas/actions.ts"

const verifyEmailChangeActionConfig = () => {
    return createEndpointConfig({
        schemas: {
            response: VerifyEmailChangeResponseSchema,
            searchParams: VerifyEmailChangeSearchParamsSchema,
        },
        hooks: {
            onError: (ctx) => {
                return ctx.json(
                    {
                        success: false,
                        redirect: false,
                        redirectURL: null,
                        error: {
                            code: "INVALID_EMAIL_CHANGE_TOKEN",
                            message: "Invalid or expired email change token.",
                        },
                    },
                    { status: 401 }
                )
            },
        },
    })
}

export const verifyEmailChangeAction = () => {
    return createEndpoint(
        "GET",
        "/email/change/verify",
        async (ctx) => {
            const { toResponse } = await verifyEmailChange(ctx.context)({
                payload: {
                    token: ctx.searchParams.token,
                },
                request: ctx.request,
                headers: ctx.request.headers,
                redirect: ctx.searchParams.redirect,
                redirectTo: ctx.searchParams.redirectTo,
                skipCSRFCheck: false,
            })
            return toResponse()
        },
        verifyEmailChangeActionConfig()
    )
}
