import { AuraAuthError } from "@/shared/errors/aura-error.ts"
import { assertUserStatus } from "@/shared/utils/assert-user-status.ts"
import { createHash, createSecretValue } from "@/exports/crypto.ts"
import { createDevice as createDeviceHelper } from "@/session/stateful/create-device.ts"
import type { InternalContextForStateful, SessionStrategy } from "@/@types/internal.ts"

export const signInCredentials = (ctx: InternalContextForStateful): SessionStrategy["signInCredentials"] => {
    const { logger, session } = ctx
    const createDevice = createDeviceHelper(ctx)

    return async ({ payload, request, cookieStore }) => {
        if (ctx.identity.skipValidation) {
            logger?.log("IDENTITY_VALIDATION_DISABLED")
        }

        const validatedPayload = ctx.identity.skipValidation ? payload : await ctx.identity.schemaRegistry.parse(payload)
        const { sub } = validatedPayload

        const user = await session.config.adapter.getUserById(sub)
        if (!user) {
            throw new AuraAuthError({ code: "AUTH_CREDENTIALS_INVALID" })
        }
        assertUserStatus(user, { headers: ctx.cookies.manager.clear(cookieStore) })

        const device = await createDevice(user.id, request)
        const sessionToken = createSecretValue(64)
        const tokenHash = await createHash(sessionToken)

        const expiresAt = new Date(Date.now() + 60 * 60 * 24 * 15 * 1000)
        const dbSession = await session.config.adapter.createSession({
            id: createSecretValue(32),
            userId: user.id,
            deviceId: device.id,
            authenticatedWith: "credentials",
            status: "active",
            mfaState: "none",
            tokenHash,
            expiresAt,
        })

        logger?.log("SIGN_IN_CREDENTIALS_SUCCESS", {
            structuredData: {
                session_id: dbSession.id,
                user_id: dbSession.userId,
                status: dbSession.status,
            },
        })
        return sessionToken
    }
}
