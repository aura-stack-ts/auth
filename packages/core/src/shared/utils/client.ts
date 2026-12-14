import { AuraAuthError } from "@/shared/errors/aura-error.ts"
import { getSafeURL } from "@/shared/utils/get-safe-url.ts"
import type { ClientContext } from "@/client/context.ts"
import type { ClientSideReturnData } from "@/@types/api.ts"
import type { OptionsWithRedirectTo } from "@/@types/client.ts"

export const getCSRFToken = async ({ client }: ClientContext) => {
    try {
        const response = await client.get("/csrfToken")
        if (!response.ok) {
            throw new AuraAuthError({ code: "CSRF_TOKEN_MISSING" })
        }
        const data = await response.json()
        const token = data.csrfToken
        if (!token) {
            throw new AuraAuthError({ code: "CSRF_TOKEN_MISSING" })
        }
        return token
    } catch (error) {
        console.error("Error fetching CSRF token:", error)
        throw new AuraAuthError({ code: "CSRF_TOKEN_MISSING", cause: error })
    }
}

export const clientAuthResponse = async <R extends ClientSideReturnData | {}>(response: Response, override?: R) => {
    if (!response.ok) {
        return override ? override : { success: false, redirect: false, redirectURL: null }
    }
    return response.json()
}

export const redirectIfConfigured = async (
    ctx: ClientContext,
    options: OptionsWithRedirectTo | undefined,
    response: Response,
    name: "redirectURL" | "signInURL" = "redirectURL"
) => {
    const json = await clientAuthResponse(response, { success: false, redirect: false, [name]: null })

    const shouldRedirect =
        options?.redirect !== false &&
        (name === "signInURL" ||
            Boolean(options?.redirectTo || options?.fallbackRedirectTo || ctx.options?.fallbackRedirectTo)) &&
        typeof window !== "undefined"

    const redirectURL = json?.[name]
    if (!shouldRedirect || !redirectURL) {
        return json
    }

    try {
        await ctx.redirectFn(redirectURL)
        return { ...json, redirect: true, [name]: null }
    } catch (error) {
        console.error("Error during client-side redirect:", error)
    }
    return json
}

export const getSafeRedirectTo = ({
    baseURL,
    trustedOrigins,
    fallbackRedirectTo,
}: {
    baseURL: string
    trustedOrigins: string[]
    fallbackRedirectTo: string | undefined
}) => {
    return <Options extends OptionsWithRedirectTo>(options?: Options) => {
        const redirectTo = getSafeURL({ baseURL, url: options?.redirectTo, trustedOrigins })
        if (redirectTo) {
            return redirectTo
        }
        if (options?.redirectTo) {
            const redirects = [options?.fallbackRedirectTo, fallbackRedirectTo].filter(Boolean)
            for (const url of redirects) {
                const redirectTo = getSafeURL({ baseURL, url: url!, trustedOrigins })
                if (redirectTo) {
                    return redirectTo
                }
            }
            return "/"
        }
        return undefined
    }
}

export const defaultRedirect = (url: string) => {
    window.location.assign(url)
}
