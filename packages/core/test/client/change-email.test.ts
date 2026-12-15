import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { createAuthClient } from "@/client/client.ts"
import type { AuthClient } from "@/@types/client.ts"
import type { createClient as createRouterClient } from "@aura-stack/router"
import { server } from "@test/mocks/server.ts"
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

describe("changeEmail Client", () => {
    test("changes the email successfully", async () => {
        server.use(
            http.post("https://client.app.com/auth/email/change", () =>
                Response.json({ success: true, redirect: false, redirectURL: null })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const payload = { currentPassword: "mypassword", newEmail: "new@example.com" }
        const response = await client.changeEmail({ payload })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/email/change", {
            body: payload,
            searchParams: { redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })

    test("returns failure when the password is incorrect", async () => {
        server.use(
            http.post("https://client.app.com/auth/email/change", () =>
                Response.json({ success: false, redirect: false, redirectURL: null }, { status: 401 })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.changeEmail({
            payload: { currentPassword: "wrongpass", newEmail: "new@example.com" },
        })
        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/email/change", {
            body: { currentPassword: "wrongpass", newEmail: "new@example.com" },
            searchParams: { redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })

    test("does not submit when the CSRF token is unavailable", async () => {
        server.use(http.get("https://client.app.com/auth/csrfToken", () => new Response(null, { status: 500 })))

        const client = createAuthClient()

        const response = await client.changeEmail({
            payload: { currentPassword: "mypassword", newEmail: "new@example.com" },
        })
        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).not.toHaveBeenCalled()
    })

    test("redirects by default when redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/email/change", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/profile" })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const payload = { currentPassword: "mypassword", newEmail: "new@example.com" }
        const response = await client.changeEmail({ payload, redirectTo: "/profile" })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/email/change", {
            body: payload,
            searchParams: { redirectTo: "/profile", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).toHaveBeenCalledWith("/profile")
    })

    test("returns redirectURL without navigating when redirect is false", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/email/change", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/profile" })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const payload = { currentPassword: "mypassword", newEmail: "new@example.com" }
        const response = await client.changeEmail({ payload, redirect: false, redirectTo: "/profile" })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: "/profile" })

        expect(postSpy).toHaveBeenCalledWith("/email/change", {
            body: payload,
            searchParams: { redirectTo: "/profile", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("redirects when redirect is true and redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/email/change", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/profile" })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const payload = { currentPassword: "mypassword", newEmail: "new@example.com" }
        const response = await client.changeEmail({ payload, redirect: true, redirectTo: "/profile" })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/email/change", {
            body: payload,
            searchParams: { redirectTo: "/profile", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).toHaveBeenCalledWith("/profile")
    })

    test("uses the global fallbackRedirectTo when redirectTo is untrusted", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/email/change", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
            fallbackRedirectTo: "/home",
        })

        const payload = { currentPassword: "mypassword", newEmail: "new@example.com" }
        const response = await client.changeEmail({
            payload,
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/email/change", {
            body: payload,
            searchParams: { redirectTo: "/home", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("prefers the per-call fallbackRedirectTo over the global fallback", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/email/change", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
            fallbackRedirectTo: "/admin/settings",
        })

        const payload = { currentPassword: "mypassword", newEmail: "new@example.com" }
        const response = await client.changeEmail({
            payload,
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
            fallbackRedirectTo: "/home",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/email/change", {
            body: payload,
            searchParams: { redirectTo: "/home", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("returns the API failure payload when the server responds with status 500", async () => {
        server.use(
            http.post("https://client.app.com/auth/email/change", () =>
                Response.json({ success: false, redirect: false, redirectURL: null }, { status: 500 })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })
        const payload = { currentPassword: "mypassword", newEmail: "new@example.com" }
        const response = await client.changeEmail({ payload })

        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })
        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/email/change", {
            body: payload,
            searchParams: { redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })
})
