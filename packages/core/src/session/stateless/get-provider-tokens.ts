import { HeadersBuilder } from "@aura-stack/router"
import { AuraAuthError } from "@/exports/shared.ts"
import { getOptionalCookie } from "@/shared/http/cookie.ts"
import { secureApiHeaders } from "@/shared/http/headers.ts"
import { shouldRefresh } from "@/shared/utils/provider-tokens.ts"
import { refreshProviderToken } from "@/shared/oauth2/refresh-tokens.ts"
import type { InternalContextForStateless, SessionStrategy } from "@/@types/internal.ts"

export const getProviderTokens = (ctx: InternalContextForStateless): SessionStrategy["getProviderTokens"] => {
    const { logger, identity, jose } = ctx

    return async ({ oauthId, provider, headers, cookieStore }) => {
        const cookieName = `${cookieStore.accessToken.name}.${oauthId}`
        const cookie = getOptionalCookie(headers, cookieName)
        if (!cookie) {
            throw new AuraAuthError({ code: "PROVIDER_TOKENS_NOT_FOUND" })
        }

        const decodedToken = await jose.manager.verifyToken(cookie)
        const tokens = await identity.schemaRegistry.parseOAuthTokens(decodedToken)
        const refreshWindow = provider.refreshWindow ?? 300
        const needsRefresh = shouldRefresh(tokens, refreshWindow)

        if (needsRefresh) {
            const refreshedTokens = await refreshProviderToken(tokens, provider!)
            logger?.log("PROVIDER_TOKENS_REFRESH_SUCCESS", {
                structuredData: {
                    oauth_id: oauthId,
                    new_expires_at: refreshedTokens.expiresAt,
                },
            })

            const encodedTokens = await jose.manager.createToken(refreshedTokens as any)
            const builder = new HeadersBuilder(secureApiHeaders)
                .setCookie(cookieName, encodedTokens, cookieStore.accessToken.attributes)
                .toHeaders()

            return {
                tokens: refreshedTokens,
                headers: builder,
            }
        }

        logger?.log("PROVIDER_TOKENS_GET_SUCCESS", {
            structuredData: {
                oauth_id: oauthId,
                tokens_returned: true,
                refresh: needsRefresh,
            },
        })
        return {
            tokens,
            headers: new Headers(secureApiHeaders),
        }
    }
}
