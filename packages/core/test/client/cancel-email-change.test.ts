import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { createAuthClient } from "@/client/client.ts"
import type { AuthClient } from "@/@types/client.ts"
import type { createClient as createRouterClient } from "@aura-stack/router"
import { server } from "@test/mocks/server.ts"
import { CSRF_TOKEN } from "@test/setup/auth.ts"

type RouterClient = ReturnType<typeof createRouterClient<AuthClient>>

const { getSpy } = vi.hoisted(() => ({
    getSpy: vi.fn<RouterClient["get"]>(),
}))

vi.mock("@aura-stack/router", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@aura-stack/router")>()

    return {
        ...actual,
        createClient: (...args: Parameters<typeof actual.createClient>) => {
            const client = actual.createClient<AuthClient>(...args)
            const originalGet = client.get

            const getSpyMethod = async (...getArgs: Parameters<typeof originalGet>) => {
                getSpy(...getArgs)
                return originalGet(...getArgs)
            }

            return new Proxy(client, {
                get(target, property, receiver) {
                    if (property === "get") {
                        return getSpyMethod
                    }
                    return Reflect.get(target, property, receiver)
                },
            })
        },
    }
})

beforeEach(() => {
    getSpy.mockClear()
    vi.stubEnv("BASE_URL", "https://client.app.com")
})

describe("cancelEmailChange Client", () => {
    test("cancels the email change with a token without requesting a CSRF token", async () => {
        server.use(
            http.get("https://client.app.com/auth/email/change/cancel", () =>
                Response.json({ success: true, redirect: false, redirectURL: null })
            )
        )

        const client = createAuthClient()

        const response = await client.cancelEmailChange({ payload: { token: "cancel-token-abc" } })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledOnce()
        expect(getSpy).toHaveBeenCalledWith("/email/change/cancel", {
            searchParams: { token: "cancel-token-abc", redirect: false },
        })
    })

    test("cancels the email change for an authenticated user without a token", async () => {
        server.use(
            http.get("https://client.app.com/auth/email/change/cancel", () =>
                Response.json({ success: true, redirect: false, redirectURL: null })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.cancelEmailChange({})
        expect(response).toEqual({ success: true, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(getSpy).toHaveBeenCalledWith("/email/change/cancel", {
            searchParams: { redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })

    test("redirects by default when redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/email/change/cancel", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/settings" })
            )
        )

        const client = createAuthClient()

        const response = await client.cancelEmailChange({
            payload: { token: "cancel-token-abc" },
            redirectTo: "/settings",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/email/change/cancel", {
            searchParams: { token: "cancel-token-abc", redirectTo: "/settings", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/settings")
    })

    test("returns redirectURL without navigating when redirect is false", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/email/change/cancel", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/settings" })
            )
        )

        const client = createAuthClient()

        const response = await client.cancelEmailChange({
            payload: { token: "cancel-token-abc" },
            redirect: false,
            redirectTo: "/settings",
        })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: "/settings" })

        expect(getSpy).toHaveBeenCalledWith("/email/change/cancel", {
            searchParams: { token: "cancel-token-abc", redirectTo: "/settings", redirect: false },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("redirects when redirect is true and redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/email/change/cancel", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/settings" })
            )
        )

        const client = createAuthClient()

        const response = await client.cancelEmailChange({
            payload: { token: "cancel-token-abc" },
            redirect: true,
            redirectTo: "/settings",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/email/change/cancel", {
            searchParams: { token: "cancel-token-abc", redirectTo: "/settings", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/settings")
    })

    test("does not navigate when the response has no redirectURL, even with a global fallback", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/email/change/cancel", () =>
                Response.json({ success: true, redirect: false, redirectURL: null })
            )
        )

        const client = createAuthClient({ fallbackRedirectTo: "/home" })

        const response = await client.cancelEmailChange({ payload: { token: "cancel-token-abc" } })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/email/change/cancel", {
            searchParams: { token: "cancel-token-abc", redirect: false },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("does not navigate when the response has no redirectURL, even with a per-call fallback", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/email/change/cancel", () =>
                Response.json({ success: true, redirect: false, redirectURL: null })
            )
        )

        const client = createAuthClient()

        const response = await client.cancelEmailChange({
            payload: { token: "cancel-token-abc" },
            fallbackRedirectTo: "/home",
        })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/email/change/cancel", {
            searchParams: { token: "cancel-token-abc", redirect: false },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("uses the global fallbackRedirectTo when redirectTo is untrusted", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/email/change/cancel", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        )

        const client = createAuthClient()

        const response = await client.cancelEmailChange({
            payload: { token: "cancel-token-abc" },
            redirect: true,
            redirectTo: "https://untrusted.example/settings",
            fallbackRedirectTo: "/home",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/email/change/cancel", {
            searchParams: { token: "cancel-token-abc", redirectTo: "/home", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("prefers the per-call fallbackRedirectTo over the global fallback", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/email/change/cancel", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        )

        const client = createAuthClient({ fallbackRedirectTo: "/admin/settings" })

        const response = await client.cancelEmailChange({
            payload: { token: "cancel-token-abc" },
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
            fallbackRedirectTo: "/home",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/email/change/cancel", {
            searchParams: { token: "cancel-token-abc", redirectTo: "/home", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("uses / as the redirectTo fallback when configured redirects are untrusted", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/email/change/cancel", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/" })
            )
        )

        const client = createAuthClient({ fallbackRedirectTo: "https://untrusted.example/settings" })

        const response = await client.cancelEmailChange({
            payload: { token: "cancel-token-abc" },
            redirect: true,
            redirectTo: "https://other-untrusted.example/admin",
            fallbackRedirectTo: "https://another-untrusted.example/admin",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/email/change/cancel", {
            searchParams: { token: "cancel-token-abc", redirectTo: "/", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/")
    })

    test("returns the API failure payload when the server responds with status 500", async () => {
        server.use(
            http.get("https://client.app.com/auth/email/change/cancel", () =>
                Response.json({ success: false, redirect: false, redirectURL: null }, { status: 500 })
            )
        )

        const client = createAuthClient()
        const response = await client.cancelEmailChange({ payload: { token: "cancel-token-abc" } })

        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })
        expect(getSpy).toHaveBeenCalledWith("/email/change/cancel", {
            searchParams: { token: "cancel-token-abc", redirect: false },
        })
    })
})
