import { getSafeURL } from "@/shared/utils/get-safe-url.ts"
import type { ClientContext } from "@/client/context.ts"
import type { OptionsWithRedirectTo } from "@/@types/client.ts"

const DEFAULT_ERROR = {
    code: "UNKNOWN_ERROR",
    message: "An error occurred while processing the request. Please try again.",
}

export const parseJsonResponse = async <T = Record<string, unknown>>(
    response: Response,
    defaultPayload: Record<string, unknown>
): Promise<T> => {
    try {
        return await response.json()
    } catch {
        return defaultPayload as T
    }
}

export const createErrorPayload = ({
    error,
    ...rest
}: { error?: Partial<{ code: string; message: string }> } & Record<string, unknown>) => {
    return {
        ...rest,
        success: false,
        error: {
            ...DEFAULT_ERROR,
            ...error,
        },
    }
}

export const createRedirectErrorPayload = ({
    redirect = "redirectURL",
    error,
    ...rest
}: {
    redirect?: "redirectURL" | "signInURL"
    error?: Partial<{ code: string; message: string }>
} & Record<string, unknown>) => {
    return {
        ...rest,
        success: false,
        redirect: false,
        [redirect]: null,
        error: {
            ...DEFAULT_ERROR,
            ...error,
        },
    }
}

export const redirectIfConfigured = async <T extends (...args: any) => void>(
    ctx: ClientContext,
    options: OptionsWithRedirectTo | undefined,
    json: Record<string, unknown>
): Promise<ReturnType<T>> => {
    const name = Object.hasOwn(json, "signInURL") ? "signInURL" : "redirectURL"

    const shouldRedirect =
        options?.redirect !== false &&
        (name === "signInURL" ||
            Boolean(options?.redirectTo || options?.fallbackRedirectTo || ctx.options?.fallbackRedirectTo)) &&
        typeof window !== "undefined"

    const redirectURL = json[name]
    if (!shouldRedirect || !redirectURL) {
        return json as ReturnType<T>
    }

    try {
        await ctx.redirectFn(redirectURL as string)
        return { ...json, redirect: true, [name]: null } as ReturnType<T>
    } catch (error) {
        console.error("Error during client-side redirect:", error)
    }
    return json as ReturnType<T>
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
