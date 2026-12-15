import { createClientContext } from "@/client/context.ts"
import { redirectIfConfigured } from "@/shared/utils/client.ts"
import { afterEach, beforeEach, describe, test, expect, vi } from "vitest"

beforeEach(() => {
    vi.stubGlobal("window", {})
})

afterEach(() => {
    vi.unstubAllGlobals()
})

describe("redirectIfConfigured", () => {
    test("returns the API response when no redirect URL is present and no redirect option is set", async () => {
        const ctx = createClientContext({ baseURL: "https://client.app.com" })
        expect(await redirectIfConfigured(ctx, {}, Response.json({ success: true, redirect: false, redirectURL: null }))).toEqual(
            { success: true, redirect: false, redirectURL: null }
        )
    })

    test("redirects to signInURL by default without redirectTo", async () => {
        const redirect = vi.fn()

        const ctx = createClientContext({ baseURL: "https://client.app.com", redirect })
        expect(
            await redirectIfConfigured(
                ctx,
                {},
                Response.json({ success: true, redirect: false, signInURL: "https://provider.com/authorize" }),
                "signInURL"
            )
        ).toEqual({ success: true, redirect: true, signInURL: null })

        expect(redirect).toHaveBeenCalledWith("https://provider.com/authorize")
    })

    test("redirects to signInURL by default when redirectTo is provided", async () => {
        const redirect = vi.fn()

        const ctx = createClientContext({ baseURL: "https://client.app.com", redirect })
        expect(
            await redirectIfConfigured(
                ctx,
                { redirectTo: "/home" },
                Response.json({
                    success: true,
                    redirect: false,
                    signInURL: "https://app.com/auth/signIn/provider?redirectTo=/home",
                }),
                "signInURL"
            )
        ).toEqual({ success: true, redirect: true, signInURL: null })

        expect(redirect).toHaveBeenCalledWith("https://app.com/auth/signIn/provider?redirectTo=/home")
    })

    test("does not redirect to signInURL when redirect is disabled", async () => {
        const redirect = vi.fn()

        const ctx = createClientContext({ baseURL: "https://client.app.com", redirect })
        expect(
            await redirectIfConfigured(
                ctx,
                { redirectTo: "/home", redirect: false },
                Response.json({
                    success: true,
                    redirect: false,
                    signInURL: "https://server/oauth/authorize?redirectTo=/home",
                }),
                "signInURL"
            )
        ).toEqual({
            success: true,
            redirect: false,
            signInURL: "https://server/oauth/authorize?redirectTo=/home",
        })

        expect(redirect).not.toHaveBeenCalled()
    })

    test("redirects to signInURL when redirect is explicitly enabled", async () => {
        const redirect = vi.fn()

        const ctx = createClientContext({ baseURL: "https://client.app.com", redirect })
        expect(
            await redirectIfConfigured(
                ctx,
                { redirectTo: "/home", redirect: true },
                Response.json({
                    success: true,
                    redirect: false,
                    signInURL: "https://server/oauth/authorize?redirectTo=/home",
                }),
                "signInURL"
            )
        ).toEqual({ success: true, redirect: true, signInURL: null })

        expect(redirect).toHaveBeenCalledWith("https://server/oauth/authorize?redirectTo=/home")
    })

    test("returns the API response when redirect is enabled but no redirect URL is present", async () => {
        const redirect = vi.fn()

        const ctx = createClientContext({ baseURL: "https://client.app.com", redirect })
        expect(
            await redirectIfConfigured(
                ctx,
                { redirect: true },
                Response.json({ success: true, redirect: false, redirectURL: null })
            )
        ).toEqual({ success: true, redirect: false, redirectURL: null })

        expect(redirect).not.toHaveBeenCalled()
    })

    test("returns the API response without navigating when redirect is disabled", async () => {
        const redirect = vi.fn()

        const ctx = createClientContext({ baseURL: "https://client.app.com", redirect })
        expect(
            await redirectIfConfigured(
                ctx,
                { redirect: false },
                Response.json({ success: true, redirect: false, redirectURL: null })
            )
        ).toEqual({ success: true, redirect: false, redirectURL: null })
        expect(redirect).not.toHaveBeenCalled()
    })

    test("navigates to the redirect URL by default when redirectTo is configured", async () => {
        const redirect = vi.fn()

        const ctx = createClientContext({ baseURL: "https://client.app.com", redirect })
        expect(
            await redirectIfConfigured(
                ctx,
                { redirectTo: "/welcome" },
                Response.json({ success: true, redirect: false, redirectURL: "/welcome" })
            )
        ).toEqual({
            success: true,
            redirect: true,
            redirectURL: null,
        })

        expect(redirect).toHaveBeenCalledWith("/welcome")
    })

    test("preserves the redirect URL without navigating when redirect is disabled", async () => {
        const redirect = vi.fn()

        const ctx = createClientContext({ baseURL: "https://client.app.com", redirect })
        expect(
            await redirectIfConfigured(
                ctx,
                { redirectTo: "/home", redirect: false },
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        ).toEqual({ success: true, redirect: false, redirectURL: "/home" })

        expect(redirect).not.toHaveBeenCalled()
    })

    test("navigates to the redirect URL when redirect is enabled", async () => {
        const redirect = vi.fn()

        const ctx = createClientContext({ baseURL: "https://client.app.com", redirect })
        expect(
            await redirectIfConfigured(
                ctx,
                { redirectTo: "/home", redirect: true },
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        ).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(redirect).toHaveBeenCalledWith("/home")
    })

    test("does not navigate to an untrusted redirect URL when redirect is disabled", async () => {
        const redirect = vi.fn()

        const ctx = createClientContext({ baseURL: "https://client.app.com", redirect })
        expect(
            await redirectIfConfigured(
                ctx,
                { redirectTo: "https://devil.com/home", redirect: false },
                Response.json({ success: true, redirect: false, redirectURL: null })
            )
        ).toEqual({ success: true, redirect: false, redirectURL: null })

        expect(redirect).not.toHaveBeenCalled()
    })

    test("does not navigate to an untrusted redirect URL when redirect is enabled", async () => {
        const redirect = vi.fn()

        const ctx = createClientContext({ baseURL: "https://client.app.com", redirect })
        expect(
            await redirectIfConfigured(
                ctx,
                { redirectTo: "https://devil.com/home", redirect: true },
                Response.json({ success: true, redirect: false, redirectURL: null })
            )
        ).toEqual({ success: true, redirect: false, redirectURL: null })

        expect(redirect).not.toHaveBeenCalled()
    })

    test("keeps the fallback redirect URL in the response when redirect is disabled", async () => {
        const redirect = vi.fn()

        const ctx = createClientContext({ baseURL: "https://client.app.com", fallbackRedirectTo: "/home", redirect })
        expect(
            await redirectIfConfigured(
                ctx,
                { redirectTo: "https://devil.com/home", redirect: false },
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        ).toEqual({ success: true, redirect: false, redirectURL: "/home" })

        expect(redirect).not.toHaveBeenCalled()
    })

    test("navigates to the configured fallback redirect URL when redirect is enabled", async () => {
        const redirect = vi.fn()

        const ctx = createClientContext({ baseURL: "https://client.app.com", fallbackRedirectTo: "/home", redirect })
        expect(
            await redirectIfConfigured(
                ctx,
                { redirectTo: "https://devil.com/home", redirect: true },
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        ).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(redirect).toHaveBeenCalledWith("/home")
    })

    test("does not navigate without a response redirect URL when redirect is disabled", async () => {
        const redirect = vi.fn()

        const ctx = createClientContext({ baseURL: "https://client.app.com", fallbackRedirectTo: "/home", redirect })
        expect(
            await redirectIfConfigured(
                ctx,
                { redirect: false },
                Response.json({ success: true, redirect: false, redirectURL: null })
            )
        ).toEqual({ success: true, redirect: false, redirectURL: null })

        expect(redirect).not.toHaveBeenCalled()
    })

    test("does not navigate without a response redirect URL when redirect is enabled", async () => {
        const redirect = vi.fn()

        const ctx = createClientContext({ baseURL: "https://client.app.com", fallbackRedirectTo: "/home", redirect })
        expect(
            await redirectIfConfigured(
                ctx,
                { redirect: true },
                Response.json({ success: true, redirect: false, redirectURL: null })
            )
        ).toEqual({ success: true, redirect: false, redirectURL: null })

        expect(redirect).not.toHaveBeenCalled()
    })
})
