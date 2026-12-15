import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { server } from "@test/mocks/server.ts"
import { CSRF_TOKEN } from "@test/setup/auth.ts"
// Don't change the order
import { clearClientSpies, getSpy, postSpy } from "@test/mocks/client-spy.ts"
import { createAuthClient } from "@/client/client.ts"

beforeEach(() => {
    clearClientSpies()
    vi.stubEnv("BASE_URL", "https://client.app.com")
})

describe("signInCredentials Client", () => {
    test("signs in with valid credentials", async () => {
        const client = createAuthClient({
            headers: { "X-CSRF-Token": CSRF_TOKEN, Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const payload = { username: "user", password: "pass" }
        const response = await client.signInCredentials({ payload })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/signIn/credentials", {
            body: payload,
            searchParams: { redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
        })
    })

    test("returns failure when the server rejects the credentials", async () => {
        server.use(
            http.post("https://client.app.com/auth/signIn/credentials", () =>
                Response.json({ success: false, redirect: false, redirectURL: null }, { status: 401 })
            )
        )

        const client = createAuthClient({
            headers: { "X-CSRF-Token": CSRF_TOKEN, Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const payload = { username: "user", password: "wrong_pass" }
        const response = await client.signInCredentials({ payload })
        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/signIn/credentials", {
            body: payload,
            searchParams: { redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
        })
    })

    test("redirects by default when redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: { "X-CSRF-Token": CSRF_TOKEN, Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const payload = { username: "user", password: "pass" }
        const response = await client.signInCredentials({ payload, redirectTo: "/dashboard" })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/signIn/credentials", {
            body: payload,
            searchParams: { redirectTo: "/dashboard", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
        })
        expect(assign).toHaveBeenCalledWith("/dashboard")
    })

    test("returns redirectURL without navigating when redirect is false", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: { "X-CSRF-Token": CSRF_TOKEN, Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const payload = { username: "user", password: "pass" }
        const response = await client.signInCredentials({ payload, redirect: false, redirectTo: "/dashboard" })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: "/dashboard" })

        expect(postSpy).toHaveBeenCalledWith("/signIn/credentials", {
            body: payload,
            searchParams: { redirectTo: "/dashboard", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("redirects when redirect is true and redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: { "X-CSRF-Token": CSRF_TOKEN, Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const payload = { username: "user", password: "pass" }
        const response = await client.signInCredentials({ payload, redirect: true, redirectTo: "/dashboard" })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/signIn/credentials", {
            body: payload,
            searchParams: { redirectTo: "/dashboard", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
        })
        expect(assign).toHaveBeenCalledWith("/dashboard")
    })

    test("uses the per-call fallbackRedirectTo before the global fallback", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: { "X-CSRF-Token": CSRF_TOKEN, Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
            fallbackRedirectTo: "/admin/settings",
        })

        const payload = { username: "user", password: "pass" }
        const response = await client.signInCredentials({
            payload,
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
            fallbackRedirectTo: "/home",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/signIn/credentials", {
            body: payload,
            searchParams: { redirectTo: "/home", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("uses the global fallbackRedirectTo when redirectTo is untrusted", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: { "X-CSRF-Token": CSRF_TOKEN, Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
            fallbackRedirectTo: "/home",
        })

        const payload = { username: "user", password: "pass" }
        const response = await client.signInCredentials({
            payload,
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/signIn/credentials", {
            body: payload,
            searchParams: { redirectTo: "/home", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("returns the API failure payload when the server responds with status 500", async () => {
        server.use(
            http.post("https://client.app.com/auth/signIn/credentials", () =>
                Response.json({ success: false, redirect: false, redirectURL: null }, { status: 500 })
            )
        )

        const client = createAuthClient({
            headers: { "X-CSRF-Token": CSRF_TOKEN, Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const payload = { username: "user", password: "pass" }
        const response = await client.signInCredentials({ payload })
        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/signIn/credentials", {
            body: payload,
            searchParams: { redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
        })
    })
})
