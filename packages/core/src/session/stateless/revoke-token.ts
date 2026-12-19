import { HeadersBuilder } from "@aura-stack/router"
import { AuraAuthError } from "@/exports/shared.ts"
import { secureApiHeaders } from "@/shared/http/headers.ts"
import { revokeProviderToken } from "@/shared/oauth2/revoke-token.ts"
import { getExpiredCookie, getOptionalCookie } from "@/shared/http/cookie.ts"
import type { InternalContextForStateless, SessionStrategy } from "@/@types/internal.ts"

export const revokeToken = (ctx: InternalContextForStateless): SessionStrategy["revokeToken"] => {
    const { logger, identity, jose } = ctx

    return async ({ oauthId, provider, disconnect, headers, cookieStore }) => {
        const cookieName = `${cookieStore.accessToken.name}.${oauthId}`
        const cookie = getOptionalCookie(headers, cookieName)
        if (!cookie) {
            throw new AuraAuthError({ code: "PROVIDER_TOKENS_NOT_FOUND" })
        }

        if (!disconnect) {
            const decodedToken = await jose.manager.verifyToken(cookie)
            const tokens = await identity.schemaRegistry.parseOAuthTokens(decodedToken)

            logger?.log("OAUTH_ACCESS_TOKEN_REQUEST_INITIATED", {
                structuredData: { provider: oauthId, hasAccessToken: !!tokens.accessToken },
            })

            await revokeProviderToken(provider, tokens.accessToken)

            logger?.log("OAUTH_ACCESS_TOKEN_SUCCESS", {
                structuredData: { provider: oauthId },
            })
        }
        const builder = new HeadersBuilder(secureApiHeaders)
            .setCookie(cookieName, "", getExpiredCookie(cookieStore.accessToken.attributes))
            .toHeaders()
        return { headers: builder }
    }
}
