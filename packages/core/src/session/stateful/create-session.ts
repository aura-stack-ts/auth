import { AuraAuthError } from "@/shared/errors/aura-error.ts"
import { createHash, createSecretValue } from "@/exports/crypto.ts"
import { createDevice as createDeviceHelper } from "@/session/stateful/create-device.ts"
import type { InternalContextForStateful, SessionStrategy } from "@/@types/internal.ts"

export const createSession = (ctx: InternalContextForStateful): SessionStrategy["createSession"] => {
    const { logger, session: sessionConfig } = ctx
    const createDevice = createDeviceHelper(ctx)

    return async ({ session, request }) => {
        logger?.log("SESSION_CREATE_START", {
            structuredData: {
                user_id: session.sub,
            },
        })

        if (ctx.identity.skipValidation) {
            logger?.log("IDENTITY_VALIDATION_DISABLED")
        }

        const payload = ctx.identity.skipValidation ? session : await ctx.identity.schemaRegistry.parse(session)

        if (!payload.sub) {
            logger?.log("SESSION_CREATE_ERROR", {
                structuredData: {
                    reason: "payload.sub is required",
                },
            })
            throw new AuraAuthError({ code: "INVALID_USER_INFO" })
        }

        const sessionToken = createSecretValue(64)
        const tokenHash = await createHash(sessionToken)

        const expiresAt = new Date(Date.now() + (sessionConfig?.config.maxAge || 60 * 60 * 24 * 15) * 1000)
        const cryptoId = createSecretValue(32)
        const { sub: userId, email, image, name, ...attributes } = payload

        let user = await sessionConfig.config.adapter.getUserById(userId as string)
        if (!user) {
            user = await sessionConfig.config.adapter.createUser({
                id: userId as string,
                name,
                email,
                image,
                attributes,
            })
            logger?.log("USER_CREATED", {
                structuredData: {
                    user_id: user.id,
                    has_email: Boolean(user.email),
                },
            })
        } else {
            user = await sessionConfig.config.adapter.updateUser(userId as string, {
                name,
                email,
                image,
                attributes,
            })
            logger?.log("USER_UPDATED", {
                structuredData: {
                    user_id: user.id,
                    has_email: Boolean(user.email),
                },
            })
        }

        const device = await createDevice(userId as string, request)
        const dbSession = await sessionConfig.config.adapter.createSession({
            id: cryptoId,
            userId: userId as string,
            deviceId: device.id,
            authenticatedWith: "credentials",
            status: "active",
            mfaState: "none",
            tokenHash,
            expiresAt,
        })

        logger?.log("SESSION_CREATE_SUCCESS", {
            structuredData: {
                session_id: dbSession.id,
                user_id: dbSession.userId,
                status: dbSession.status,
                expires_at: dbSession?.expiresAt?.toISOString(),
            },
        })
        return sessionToken
    }
}
