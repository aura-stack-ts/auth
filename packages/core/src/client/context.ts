import { createClient as createClientAPI } from "@aura-stack/router"
import { getEnv } from "@/shared/utils/get-env.ts"
import { AuraAuthError } from "@/shared/errors/aura-error.ts"
import { defaultRedirect, getSafeRedirectTo } from "@/shared/utils/client.ts"
import type { AuthClient, AuthClientOptions } from "@/@types/client.ts"

export const createClient = createClientAPI<AuthClient>

export const createClientContext = (options?: AuthClientOptions) => {
    const baseURL = getEnv("BASE_URL") || options?.baseURL || (typeof window !== "undefined" && window.location.origin)
    if (!baseURL) {
        throw new AuraAuthError({ code: "CLIENT_BASE_URL_MISSING" })
    }

    const client = createClient({
        baseURL,
        cache: "no-store",
        credentials: "include",
        basePath: options?.basePath ?? "/auth",
        ...options,
    })
    const trustedOrigins = [...(options?.trustedOrigins ? options.trustedOrigins : []), baseURL]

    const getSafeRedirect = getSafeRedirectTo({ baseURL, trustedOrigins, fallbackRedirectTo: options?.fallbackRedirectTo })
    const redirectFn = options?.redirect ?? defaultRedirect

    return {
        client,
        options,
        getSafeRedirect,
        redirectFn,
    }
}

export type ClientContext = ReturnType<typeof createClientContext>
