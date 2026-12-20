import { AuraAuthError } from "@/shared/errors/aura-error.ts"
import { createHash, createSecretValue, hashPassword } from "@/exports/crypto.ts"
import { createDevice as createDeviceHelper } from "@/session/stateful/create-device.ts"
import type { InternalContextForStateful, SessionStrategy } from "@/@types/internal.ts"

/**
 * @todo Add transaction support for the signUp process to ensure atomicity and rollback in case of errors.
 */
export const signUp = (ctx: InternalContextForStateful): SessionStrategy["signUp"] => {
    const { logger, session } = ctx
    const createDevice = createDeviceHelper(ctx)

    return async ({ payload, request }): Promise<string> => {
        logger?.log("SESSION_CREATE_START", {
            structuredData: {
                strategy: "stateful",
                operation: "signUp",
            },
        })

        if (ctx.identity.skipValidation) {
            logger?.log("IDENTITY_VALIDATION_DISABLED")
        }

        const { password } = payload
        const validatedPayload = ctx.identity.skipValidation ? payload : await ctx.identity.schemaRegistry.parse(payload)
        const { sub: _sub, email: rawEmail, name, image, ...attributes } = validatedPayload
        const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : rawEmail

        if (email) {
            const getEmail = await session.config.adapter.getUserByEmail(email)
            if (getEmail) {
                throw new AuraAuthError({ code: "EMAIL_ALREADY_REGISTERED" })
            }
        }

        const userId = createSecretValue(32)
        const user = await session.config.adapter.createUser({
            id: userId,
            name,
            email,
            image,
            attributes,
            status: "active",
            emailVerifiedAt: null,
            deletedAt: null,
        })
        logger?.log("USER_CREATED", {
            structuredData: {
                operation: "signUp",
                user_id: user.id,
                has_email: Boolean(user.email),
            },
        })

        const account = await session.config.adapter.createAccount({
            id: createSecretValue(32),
            userId: user.id,
            provider: "credentials",
            providerUserId: user.id,
            type: "credentials",
            status: "active",
        })

        if (password !== undefined && password !== null) {
            if (typeof password !== "string" || password.length === 0) {
                throw new AuraAuthError({ code: "AUTH_CREDENTIALS_INVALID" })
            }
            const passwordHash = await hashPassword(password)
            await session.config.adapter.createCredentialAccount({
                accountId: account.id,
                passwordHash,
            })
        }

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

        logger?.log("SESSION_CREATE_SUCCESS", {
            structuredData: {
                operation: "signUp",
                session_id: dbSession.id,
                user_id: dbSession.userId,
                status: dbSession.status,
            },
        })

        return sessionToken
    }
}
