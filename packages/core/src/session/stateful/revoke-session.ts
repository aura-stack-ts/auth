import { AuraAuthError } from "@/shared/errors/aura-error.ts"
import type { InternalContextForStateful, SessionStrategy } from "@/@types/internal.ts"

/**
 * Is the function beeng used ?
 */
export const revokeSession = (ctx: InternalContextForStateful): SessionStrategy["revokeSession"] => {
    const { logger, session } = ctx

    return async ({ sessionId }) => {
        if (!sessionId) {
            logger?.log("SESSION_REVOKE_ERROR", {
                structuredData: {
                    reason: "missing_session_id",
                },
            })
            throw new AuraAuthError({ code: "INVALID_USER_INFO" })
        }

        await session.config.adapter.revokeSession(sessionId, "user_logout")

        logger?.log("SESSION_REVOKE_SUCCESS", {
            structuredData: {
                session_id: sessionId,
                reason: "user_logout",
            },
        })
    }
}
