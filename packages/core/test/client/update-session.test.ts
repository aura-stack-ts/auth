import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { server } from "@test/mocks/server.ts"
import { createAuthClient } from "@/client/client.ts"
import { sessionPayload } from "@test/setup/presets.ts"
import { CSRF_TOKEN, SESSION_TOKEN } from "@test/setup/auth.ts"
import type { AuthClient } from "@/@types/client.ts"
import type { createClient as createRouterClient } from "@aura-stack/router"

type RouterClient = ReturnType<typeof createRouterClient<AuthClient>>

const { patchSpy, getSpy } = vi.hoisted(() => ({
    patchSpy: vi.fn<RouterClient["patch"]>(),
    getSpy: vi.fn<RouterClient["get"]>(),
}))

vi.mock("@aura-stack/router", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@aura-stack/router")>()

    return {
        ...actual,
        createClient: (...args: Parameters<typeof actual.createClient>) => {
            const client = actual.createClient<AuthClient>(...args)
            const originalGet = client.get
            const originalPatch = client.patch

            const patchSpyMethod = async (...patchArgs: Parameters<typeof originalPatch>) => {
                patchSpy(...patchArgs)
                return originalPatch(...patchArgs)
            }
            const getSpyMethod = async (...getArgs: Parameters<typeof originalGet>) => {
                getSpy(...getArgs)
                return originalGet(...getArgs)
            }

            return new Proxy(client, {
                get(target, property, receiver) {
                    if (property === "patch") {
                        return patchSpyMethod
                    }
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
    patchSpy.mockClear()
    vi.stubEnv("BASE_URL", "https://client.app.com")
})

describe("updateSession Client", () => {
    test("updates the session", async () => {
        const client = createAuthClient({
            headers: {
                "X-CSRF_Token": CSRF_TOKEN,
                Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
            },
        })
        const expires = new Date(Date.now() + 60 * 60 * 1000)

        const response = await client.updateSession({ session: { user: { name: "Alice" }, expires: expires.toISOString() } })
        expect(response).toEqual({
            success: true,
            session: { user: { ...sessionPayload, name: "Alice" }, expires: expires.toISOString() },
            redirect: false,
            redirectURL: null,
        })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(patchSpy).toHaveBeenCalledWith("/session", {
            body: { user: { name: "Alice" }, expires },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
            searchParams: { redirect: false },
        })
    })

    test("does not submit the update when the CSRF token is unavailable", async () => {
        server.use(
            http.get("https://client.app.com/auth/csrfToken", () => {
                return Response.json(null)
            })
        )

        const client = createAuthClient({
            headers: {
                Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}`,
            },
        })
        const response = await client.updateSession({
            session: { user: { name: "Alice" }, expires: new Date().toISOString() },
        })
        expect(response).toEqual({ success: false, session: null, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(patchSpy).not.toHaveBeenCalled()
    })

    test("returns failure when there is no active session", async () => {
        const client = createAuthClient({
            headers: {
                "X-CSRF_Token": CSRF_TOKEN,
                Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
            },
        })
        const response = await client.updateSession({ session: {} })
        expect(response).toEqual({ success: false, session: null, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(patchSpy).toHaveBeenCalledWith("/session", {
            body: { user: {}, expires: undefined },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
            searchParams: { redirect: false },
        })
    })

    test("redirects by default when redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: {
                "X-CSRF_Token": CSRF_TOKEN,
                Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
            },
        })
        const expires = new Date(Date.now() + 60 * 60 * 1000)
        const response = await client.updateSession({
            session: { user: { name: "Alice" }, expires: expires.toISOString() },
            redirectTo: "/dashboard",
        })
        expect(response).toEqual({
            success: true,
            session: { user: { ...sessionPayload, name: "Alice" }, expires: expect.any(String) },
            redirect: true,
            redirectURL: null,
        })

        expect(patchSpy).toHaveBeenCalledWith("/session", {
            body: { user: { name: "Alice" }, expires },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
            searchParams: { redirectTo: "/dashboard", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/dashboard")
    })

    test("returns redirectURL without navigating when redirect is false", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: {
                "X-CSRF_Token": CSRF_TOKEN,
                Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
            },
        })
        const expires = new Date(Date.now() + 60 * 60 * 1000)
        const response = await client.updateSession({
            session: { user: { name: "Alice" }, expires: expires.toISOString() },
            redirect: false,
            redirectTo: "/dashboard",
        })
        expect(response).toEqual({
            success: true,
            session: { user: { ...sessionPayload, name: "Alice" }, expires: expect.any(String) },
            redirect: false,
            redirectURL: "/dashboard",
        })

        expect(patchSpy).toHaveBeenCalledWith("/session", {
            body: { user: { name: "Alice" }, expires },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
            searchParams: { redirectTo: "/dashboard", redirect: false },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("redirects when redirect is true and redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: {
                "X-CSRF_Token": CSRF_TOKEN,
                Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
            },
        })
        const expires = new Date(Date.now() + 60 * 60 * 1000)
        const response = await client.updateSession({
            session: { user: { name: "Alice" }, expires: expires.toISOString() },
            redirect: true,
            redirectTo: "/dashboard",
        })
        expect(response).toEqual({
            success: true,
            session: { user: { ...sessionPayload, name: "Alice" }, expires: expect.any(String) },
            redirect: true,
            redirectURL: null,
        })

        expect(patchSpy).toHaveBeenCalledWith("/session", {
            body: { user: { name: "Alice" }, expires },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
            searchParams: { redirectTo: "/dashboard", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/dashboard")
    })

    test("uses the per-call fallbackRedirectTo before the global fallback", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: {
                "X-CSRF_Token": CSRF_TOKEN,
                Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
            },
            fallbackRedirectTo: "/admin/settings",
        })
        const expires = new Date(Date.now() + 60 * 60 * 1000)
        const response = await client.updateSession({
            session: { user: { name: "Alice" }, expires: expires.toISOString() },
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
            fallbackRedirectTo: "/home",
        })
        expect(response).toEqual({
            success: true,
            session: { user: { ...sessionPayload, name: "Alice" }, expires: expect.any(String) },
            redirect: true,
            redirectURL: null,
        })

        expect(patchSpy).toHaveBeenCalledWith("/session", {
            body: { user: { name: "Alice" }, expires },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
            searchParams: { redirectTo: "/home", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("uses the global fallbackRedirectTo when redirectTo is untrusted", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: {
                "X-CSRF_Token": CSRF_TOKEN,
                Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
            },
            fallbackRedirectTo: "/home",
        })
        const expires = new Date(Date.now() + 60 * 60 * 1000)
        const response = await client.updateSession({
            session: { user: { name: "Alice" }, expires: expires.toISOString() },
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
        })
        expect(response).toEqual({
            success: true,
            session: { user: { ...sessionPayload, name: "Alice" }, expires: expect.any(String) },
            redirect: true,
            redirectURL: null,
        })

        expect(patchSpy).toHaveBeenCalledWith("/session", {
            body: { user: { name: "Alice" }, expires },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
            searchParams: { redirectTo: "/home", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("returns the API failure payload when the server responds with status 500", async () => {
        server.use(
            http.patch("https://client.app.com/auth/session", () =>
                Response.json({ success: false, session: null, redirect: false, redirectURL: null }, { status: 500 })
            )
        )

        const client = createAuthClient({
            headers: {
                "X-CSRF_Token": CSRF_TOKEN,
                Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
            },
        })
        const response = await client.updateSession({ session: { user: { name: "Alice" } } })
        expect(response).toEqual({ success: false, session: null, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(patchSpy).toHaveBeenCalledWith("/session", {
            body: { user: { name: "Alice" }, expires: undefined },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
            searchParams: { redirect: false },
        })
    })
})
