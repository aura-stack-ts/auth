import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { createAuthClient } from "@/client/client.ts"
import { server } from "@test/mocks/server.ts"
import { SESSION_TOKEN } from "@test/setup/auth.ts"
import type { AuthClient } from "@/@types/client.ts"
import type { createClient as createRouterClient } from "@aura-stack/router"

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

describe("verifyEmailChange Client", () => {
    test("sends the verification token to the server", async () => {
        const client = createAuthClient({
            headers: { Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}` },
        })
        const response = await client.verifyEmailChange({ payload: { token: "invalid-token" } })
        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/email/change/verify", {
            searchParams: { token: "invalid-token", redirect: false },
        })
    })

    test("redirects by default when redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/email/change/verify", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/email-updated" })
            )
        )

        const client = createAuthClient()

        const response = await client.verifyEmailChange({
            payload: { token: "change-token-abc" },
            redirectTo: "/email-updated",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/email/change/verify", {
            searchParams: { token: "change-token-abc", redirectTo: "/email-updated", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/email-updated")
    })

    test("returns redirectURL without navigating when redirect is false", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/email/change/verify", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/email-updated" })
            )
        )

        const client = createAuthClient()

        const response = await client.verifyEmailChange({
            payload: { token: "change-token-abc" },
            redirect: false,
            redirectTo: "/email-updated",
        })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: "/email-updated" })

        expect(getSpy).toHaveBeenCalledWith("/email/change/verify", {
            searchParams: { token: "change-token-abc", redirectTo: "/email-updated", redirect: false },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("redirects when redirect is true and redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/email/change/verify", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/email-updated" })
            )
        )

        const client = createAuthClient()

        const response = await client.verifyEmailChange({
            payload: { token: "change-token-abc" },
            redirect: true,
            redirectTo: "/email-updated",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/email/change/verify", {
            searchParams: { token: "change-token-abc", redirectTo: "/email-updated", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/email-updated")
    })

    test("uses the per-call fallbackRedirectTo before the global fallback", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/email/change/verify", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        )

        const client = createAuthClient({
            fallbackRedirectTo: "/admin/settings",
        })

        const response = await client.verifyEmailChange({
            payload: { token: "change-token-abc" },
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
            fallbackRedirectTo: "/home",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/email/change/verify", {
            searchParams: { token: "change-token-abc", redirectTo: "/home", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("uses the global fallbackRedirectTo when redirectTo is untrusted", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/email/change/verify", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        )

        const client = createAuthClient({
            fallbackRedirectTo: "/home",
        })

        const response = await client.verifyEmailChange({
            payload: { token: "change-token-abc" },
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/email/change/verify", {
            searchParams: { token: "change-token-abc", redirectTo: "/home", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("returns the API failure payload when the server responds with status 500", async () => {
        server.use(
            http.get("https://client.app.com/auth/email/change/verify", () =>
                Response.json({ success: false, redirect: false, redirectURL: null }, { status: 500 })
            )
        )

        const client = createAuthClient()

        const response = await client.verifyEmailChange({ payload: { token: "change-token-abc" } })
        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/email/change/verify", {
            searchParams: { token: "change-token-abc", redirect: false },
        })
    })
})
