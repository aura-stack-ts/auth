import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { server } from "@test/mocks/server.ts"
// Don't change the order
import { clearClientSpies, getSpy } from "@test/mocks/client-spy.ts"
import { createAuthClient } from "@/client/client.ts"

beforeEach(() => {
    clearClientSpies()
    vi.stubEnv("BASE_URL", "https://client.app.com")
})

describe("verifyMagicLink Client", () => {
    test("returns failure when the magic-link token is invalid", async () => {
        const client = createAuthClient()

        const response = await client.verifyMagicLink("invalid-token")
        expect(response).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "INVALID_VERIFICATION_TOKEN",
                message: "Invalid or expired verification token",
            },
        })

        expect(getSpy).toHaveBeenCalledWith("/signIn/magicLink/verify", {
            searchParams: { token: "invalid-token", redirect: false },
        })
    })

    test("does not navigate to a server-provided URL without redirectTo", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const samePageURL = "https://client.app.com/auth/signIn/magicLink/verify?token=magic-token-xyz"
        server.use(
            http.get("https://client.app.com/auth/signIn/magicLink/verify", () =>
                Response.json({ success: true, redirect: true, redirectURL: samePageURL })
            )
        )

        const client = createAuthClient()

        const response = await client.verifyMagicLink("magic-token-xyz", { redirect: true })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: samePageURL })

        expect(getSpy).toHaveBeenCalledWith("/signIn/magicLink/verify", {
            searchParams: { token: "magic-token-xyz", redirect: false },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("redirects by default when redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/signIn/magicLink/verify", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/dashboard" })
            )
        )

        const client = createAuthClient()

        const response = await client.verifyMagicLink("magic-token-xyz", { redirectTo: "/dashboard" })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/signIn/magicLink/verify", {
            searchParams: { token: "magic-token-xyz", redirectTo: "/dashboard", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/dashboard")
    })

    test("returns redirectURL without navigating when redirect is false", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/signIn/magicLink/verify", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/dashboard" })
            )
        )

        const client = createAuthClient()

        const response = await client.verifyMagicLink("magic-token-xyz", {
            redirect: false,
            redirectTo: "/dashboard",
        })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: "/dashboard" })

        expect(getSpy).toHaveBeenCalledWith("/signIn/magicLink/verify", {
            searchParams: { token: "magic-token-xyz", redirectTo: "/dashboard", redirect: false },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("redirects when redirect is true and redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/signIn/magicLink/verify", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/dashboard" })
            )
        )

        const client = createAuthClient()

        const response = await client.verifyMagicLink("magic-token-xyz", {
            redirect: true,
            redirectTo: "/dashboard",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/signIn/magicLink/verify", {
            searchParams: { token: "magic-token-xyz", redirectTo: "/dashboard", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/dashboard")
    })

    test("uses the per-call fallbackRedirectTo before the global fallback", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/signIn/magicLink/verify", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        )

        const client = createAuthClient({
            baseURL: "https://client.app.com",
            fallbackRedirectTo: "/admin/settings",
        })

        const response = await client.verifyMagicLink("magic-token-xyz", {
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
            fallbackRedirectTo: "/home",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/signIn/magicLink/verify", {
            searchParams: { token: "magic-token-xyz", redirectTo: "/home", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("uses the global fallbackRedirectTo when redirectTo is untrusted", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/signIn/magicLink/verify", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        )

        const client = createAuthClient({
            baseURL: "https://client.app.com",
            fallbackRedirectTo: "/home",
        })

        const response = await client.verifyMagicLink("magic-token-xyz", {
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/signIn/magicLink/verify", {
            searchParams: { token: "magic-token-xyz", redirectTo: "/home", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("returns the API failure payload when the server responds with status 500", async () => {
        server.use(
            http.get("https://client.app.com/auth/signIn/magicLink/verify", () =>
                Response.json(
                    {
                        success: false,
                        redirect: false,
                        redirectURL: null,
                        error: {
                            code: "UNKNOWN_ERROR",
                            message: "An error occurred while processing the request. Please try again.",
                        },
                    },
                    { status: 500 }
                )
            )
        )

        const client = createAuthClient()

        const response = await client.verifyMagicLink("magic-token-xyz")
        expect(response).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "UNKNOWN_ERROR",
                message: "An error occurred while processing the request. Please try again.",
            },
        })

        expect(getSpy).toHaveBeenCalledWith("/signIn/magicLink/verify", {
            searchParams: { token: "magic-token-xyz", redirect: false },
        })
    })
})
