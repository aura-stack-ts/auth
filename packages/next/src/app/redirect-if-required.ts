import { redirect } from "next/navigation"
import { cookies } from "next/headers"
import { parseSetCookie } from "@aura-stack/react/cookies"
import type { APIOptionsWithRedirectTo } from "@/@types"

/**
 * Internal helper to sync Set-Cookie headers from Aura Auth to Next.js cookie store.
 */
export const setCookies = async (responseHeaders: Headers) => {
    const cookieStore = await cookies()
    const setCookies = responseHeaders?.getSetCookie()
    for (const cookieStr of setCookies) {
        const { name, value, ...options } = parseSetCookie(cookieStr)
        cookieStore.set(name, value ?? "", options)
    }
}

export const redirectIfRequired = async <T>({
    output,
    options,
}: {
    output:
        | { redirect: boolean; redirectURL: string | null; headers: Headers }
        | { redirect: boolean; signInURL: string | null; headers: Headers }
    options?: APIOptionsWithRedirectTo
}): Promise<T> => {
    await setCookies(output.headers)
    const isSignIn = "signInURL" in output
    const redirectURL = isSignIn ? output.signInURL : output.redirectURL

    const shouldRedirect = isSignIn ? options?.redirect !== false : Boolean(options?.redirectTo || options?.fallbackRedirectTo)

    if (!shouldRedirect || !redirectURL) {
        return output as T
    }

    return redirect(redirectURL)
}
