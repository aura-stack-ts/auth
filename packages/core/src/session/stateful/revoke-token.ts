import { AuraAuthError } from "@/shared/errors/aura-error.ts"
import { secureApiHeaders } from "@/shared/http/headers.ts"
import { revokeProviderToken } from "@/shared/oauth2/revoke-token.ts"
import type { SessionWithUserEntity } from "@/@types/entities.ts"
import type { InternalContextForStateful, SessionStrategy } from "@/@types/internal.ts"

export const revokeToken = (ctx: InternalContextForStateful): SessionStrategy["revokeToken"] => {
    const { logger, session } = ctx

    return async ({ oauthId, provider, disconnect, rawSession }) => {
        logger?.log("OAUTH_ACCOUNT_MISSING", {
            structuredData: {
                provider: oauthId,
                operation: "revokeToken",
                disconnect,
            },
        })
        const sessionByToken = rawSession as SessionWithUserEntity

        const isExpired = Date.now() > sessionByToken.expiresAt.getTime()
        if (sessionByToken.status !== "active" || isExpired) {
            if (isExpired) {
                await session.config.adapter.revokeSession(sessionByToken.id, "user_logout")
            }
            throw new AuraAuthError({ code: "SESSION_NOT_FOUND" })
        }

        const accounts = await session.config.adapter.getAccountsByUserId(sessionByToken.userId)
        const account = accounts.find((account) => account.provider === oauthId)
        if (!account) {
            throw new AuraAuthError({ code: "OAUTH_UNLINKED_ACCOUNT_ERROR" })
        }

        const oauthAccount = await session.config.adapter.getOAuthAccount(account?.id)
        if (!oauthAccount) {
            throw new AuraAuthError({ code: "OAUTH_UNLINKED_ACCOUNT_ERROR" })
        }

        if (!disconnect) {
            logger?.log("OAUTH_ACCOUNT_MISSING", {
                structuredData: { provider: oauthId, hasAccessToken: !!oauthAccount.accessToken },
            })
            await revokeProviderToken(provider, oauthAccount.accessToken)
        }

        await session.config.adapter.updateAccountStatus(oauthAccount.accountId, "unlinked")

        logger?.log("OAUTH_ACCESS_TOKEN_RESOLVED", {
            structuredData: {
                provider: oauthId,
                account_unlinked: disconnect,
            },
        })

        return { headers: new Headers(secureApiHeaders) }
    }
}
