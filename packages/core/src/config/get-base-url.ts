import { getEnv } from "@/shared/utils/get-env.ts"
import { AuraAuthError } from "@/shared/errors/aura-error.ts"
import { getBaseURLFromProxyHeaders, getHostFromForwarded, getProtoFromForwarded } from "@/shared/utils/proxy-headers-source.ts"
import type { AuthConfig } from "@/@types/config.ts"
import type { GlobalContext } from "@aura-stack/router/types"
import type { Identities, SchemaTypes } from "@/identity/index.ts"

const resolvedBaseURL = (baseURL?: string) => {
    const envBaseURL = getEnv("BASE_URL")
    return envBaseURL !== "/" ? (envBaseURL ?? baseURL) : baseURL
}

export const getBaseURLConfig = <Identity extends Identities, SignUpSchema extends SchemaTypes>(
    config: AuthConfig<Identity, SignUpSchema> | undefined
) => {
    const baseURL = resolvedBaseURL(config?.baseURL)
    /**
     * @todo remove the check for baseURL !== "/". It's added by vitest
     */
    if (!baseURL || baseURL === "/") return undefined
    if (!URL.canParse(baseURL)) {
        throw new AuraAuthError({ code: "INVALID_BASE_URL_CONFIG" })
    }
    const url = new URL(baseURL)
    if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new AuraAuthError({ code: "INVALID_BASE_URL_CONFIG" })
    }
    return url.origin
}

export const getBaseURL = async ({
    ctx,
    request,
    headers: headersInit,
}: {
    ctx?: GlobalContext
    request?: Request
    headers?: HeadersInit
}) => {
    const baseURL = resolvedBaseURL(ctx?.baseURL)
    if (baseURL && baseURL !== "/") return baseURL
    if (ctx?.trustedProxyHeaders) {
        const headers = new Headers(request?.headers ?? headersInit ?? {})
        if (Array.isArray(ctx.trustedProxyHeaders)) {
            return getBaseURLFromProxyHeaders(headers, ctx.trustedProxyHeaders)
        }
        const protocol = getProtoFromForwarded(headers) ?? headers?.get("X-Forwarded-Proto") ?? "http"
        const host = headers?.get("Host") ?? getHostFromForwarded(headers) ?? headers?.get("X-Forwarded-Host") ?? null
        if (host && URL.canParse(`${protocol}://${host}`)) {
            return `${protocol}://${host}`
        }
        throw new AuraAuthError({ code: "INVALID_AUTH_CONFIGURATION" })
    }
    try {
        return new URL(request?.url ?? "not-found").origin
    } catch (cause) {
        throw new AuraAuthError({ code: "INVALID_AUTH_CONFIGURATION", cause })
    }
}
