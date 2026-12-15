import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { createAuthClient } from "@/client/client.ts"
import { server } from "@test/mocks/server.ts"
import type { AuthClient } from "@/@types/client.ts"
import type { createClient as createRouterClient } from "@aura-stack/router"
import { CSRF_TOKEN } from "@test/setup/auth.ts"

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

describe("sendVerificationEmail Client", () => {
    test("sends a verification email", async () => {
        server.use(
            http.post("https://client.app.com/auth/emailVerification/send", () =>
                Response.json({ success: true, redirect: false, redirectURL: null })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.sendVerificationEmail("user@example.com")
        expect(response).toEqual({ success: true, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/emailVerification/send", {
            body: { email: "user@example.com" },
            searchParams: { redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })

    test("returns failure when the server rejects the request", async () => {
        server.use(
            http.post("https://client.app.com/auth/emailVerification/send", () =>
                Response.json({ success: false, redirect: false, redirectURL: null }, { status: 500 })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.sendVerificationEmail("user@example.com")
        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/emailVerification/send", {
            body: { email: "user@example.com" },
            searchParams: { redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })

    test("does not submit when the CSRF token is unavailable", async () => {
        server.use(http.get("https://client.app.com/auth/csrfToken", () => new Response(null, { status: 500 })))

        const client = createAuthClient()

        const response = await client.sendVerificationEmail("user@example.com")
        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).not.toHaveBeenCalled()
    })

    test("redirects by default when redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/emailVerification/send", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/verify-sent" })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.sendVerificationEmail("user@example.com", { redirectTo: "/verify-sent" })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/emailVerification/send", {
            body: { email: "user@example.com" },
            searchParams: { redirectTo: "/verify-sent", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).toHaveBeenCalledWith("/verify-sent")
    })

    test("returns redirectURL without navigating when redirect is false", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/emailVerification/send", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/verify-sent" })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.sendVerificationEmail("user@example.com", {
            redirect: false,
            redirectTo: "/verify-sent",
        })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: "/verify-sent" })

        expect(postSpy).toHaveBeenCalledWith("/emailVerification/send", {
            body: { email: "user@example.com" },
            searchParams: { redirectTo: "/verify-sent", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("redirects when redirect is true and redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/emailVerification/send", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/verify-sent" })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.sendVerificationEmail("user@example.com", {
            redirect: true,
            redirectTo: "/verify-sent",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/emailVerification/send", {
            body: { email: "user@example.com" },
            searchParams: { redirectTo: "/verify-sent", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).toHaveBeenCalledWith("/verify-sent")
    })

    test("uses the per-call fallbackRedirectTo before the global fallback", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/emailVerification/send", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
            fallbackRedirectTo: "/admin/settings",
        })

        const response = await client.sendVerificationEmail("user@example.com", {
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
            fallbackRedirectTo: "/home",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/emailVerification/send", {
            body: { email: "user@example.com" },
            searchParams: { redirectTo: "/home", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("uses the global fallbackRedirectTo when redirectTo is untrusted", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/emailVerification/send", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
            fallbackRedirectTo: "/home",
        })

        const response = await client.sendVerificationEmail("user@example.com", {
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/emailVerification/send", {
            body: { email: "user@example.com" },
            searchParams: { redirectTo: "/home", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })
})
