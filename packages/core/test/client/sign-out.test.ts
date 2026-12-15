import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { server } from "@test/mocks/server.ts"
import { createAuthClient } from "@/client/client.ts"
import { CSRF_TOKEN, SESSION_TOKEN } from "@test/setup/auth.ts"
import type { AuthClient } from "@/@types/client.ts"
import type { createClient as createRouterClient } from "@aura-stack/router"

type RouterClient = ReturnType<typeof createRouterClient<AuthClient>>

const { postSpy, getSpy } = vi.hoisted(() => ({
    postSpy: vi.fn<RouterClient["post"]>(),
    getSpy: vi.fn<RouterClient["get"]>(),
}))

vi.mock("@aura-stack/router", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@aura-stack/router")>()

    return {
        ...actual,

        createClient: (...args: Parameters<typeof actual.createClient>) => {
            const client = actual.createClient<AuthClient>(...args)
            const originalGet = client.get
            const originalPost = client.post

            const postSpyMethod = async (...postArgs: Parameters<typeof originalPost>) => {
                postSpy(...postArgs)
                return originalPost(...postArgs)
            }

            const getSpyMethod = async (...getArgs: Parameters<typeof originalGet>) => {
                getSpy(...getArgs)
                return originalGet(...getArgs)
            }

            return new Proxy(client, {
                get(target, property, receiver) {
                    if (property === "post") {
                        return postSpyMethod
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
    postSpy.mockClear()
    vi.stubEnv("BASE_URL", "https://client.app.com")
})

describe("signOut Client", () => {
    test("signs out successfully when the CSRF token and session are valid", async () => {
        const client = createAuthClient({
            headers: {
                Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
            },
        })

        const response = await client.signOut()
        expect(response).toEqual({
            success: true,
            redirect: false,
            redirectURL: null,
        })

        expect(postSpy).toHaveBeenCalledOnce()
        expect(postSpy).toHaveBeenCalledWith("/signOut", {
            searchParams: {
                redirect: false,
                token_type_hint: "session_token",
            },
            headers: {
                "X-CSRF-Token": CSRF_TOKEN,
            },
        })
    })

    test("does not submit the sign-out request when the CSRF token is unavailable", async () => {
        server.use(
            http.get("https://client.app.com/auth/csrfToken", async () => {
                return Response.json(null)
            })
        )

        const client = createAuthClient()

        const response = await client.signOut()
        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalled()
        expect(postSpy).not.toHaveBeenCalled()
    })

    test("redirects to redirectTo by default after signing out", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: {
                Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
            },
        })

        const response = await client.signOut({ redirectTo: "/logout" })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/signOut", {
            searchParams: { redirectTo: "/logout", redirect: false, token_type_hint: "session_token" },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).toHaveBeenCalledWith("/logout")
    })

    test("returns redirectURL without navigating when redirect is false", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: {
                Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
            },
        })

        const response = await client.signOut({ redirect: false, redirectTo: "/logout" })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: "/logout" })

        expect(postSpy).toHaveBeenCalledWith("/signOut", {
            searchParams: { redirectTo: "/logout", redirect: false, token_type_hint: "session_token" },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("redirects to redirectTo when redirect is true", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: {
                Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
            },
        })

        const response = await client.signOut({ redirect: true, redirectTo: "/logout" })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/signOut", {
            searchParams: { redirectTo: "/logout", redirect: false, token_type_hint: "session_token" },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(window.location.assign).toHaveBeenCalledWith("/logout")
    })

    test("uses the per-call fallbackRedirectTo instead of the global fallback", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: {
                Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
            },
            fallbackRedirectTo: "/admin/settings",
        })
        const response = await client.signOut({
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
            fallbackRedirectTo: "/home",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/signOut", {
            searchParams: {
                redirectTo: "/home",
                redirect: false,
                token_type_hint: "session_token",
            },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(window.location.assign).toHaveBeenCalledWith("/home")
    })

    test("uses the global fallbackRedirectTo for an untrusted redirectTo", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: {
                Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
            },
            fallbackRedirectTo: "/home",
        })
        const response = await client.signOut({ redirect: true, redirectTo: "https://untrusted.example/dashboard" })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/signOut", {
            searchParams: {
                redirectTo: "/home",
                redirect: false,
                token_type_hint: "session_token",
            },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(window.location.assign).toHaveBeenCalledWith("/home")
    })

    test("returns the API failure payload when the server responds with status 500", async () => {
        server.use(
            http.post("https://client.app.com/auth/signOut", () =>
                Response.json({ success: false, redirect: false, redirectURL: null }, { status: 500 })
            )
        )

        const client = createAuthClient({
            headers: {
                Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
            },
        })

        const response = await client.signOut()
        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/signOut", {
            searchParams: { redirect: false, token_type_hint: "session_token" },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })
})
