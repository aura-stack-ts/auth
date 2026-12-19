import { describe, test, expect } from "vitest"
import { GET } from "@test/setup/auth.ts"
import { setCookie } from "@/shared/http/cookie.ts"

describe("csrfTokenAction", () => {
    test("generates a CSRF token and sets it in a cookie", async () => {
        const response = await GET(new Request("https://example.com/auth/csrfToken"))

        expect(await response.json()).toEqual({ csrfToken: expect.any(String) })
        expect(response.status).toBe(200)

        expect(response.headers).toHaveValidSecurityHeaders({ "content-type": "application/json" })
        expect(response.headers).toHaveValidSetCookies([
            expect.objectContaining({
                name: "__Host-aura-auth.csrf_token",
                value: expect.any(String),
                httpOnly: true,
                secure: true,
                sameSite: "strict",
            }),
        ])
    })

    test("returns the same CSRF token if the cookie is valid", async () => {
        const response = await GET(new Request("https://example.com/auth/csrfToken"))
        const { csrfToken } = await response.json()

        const refetch = await GET(
            new Request("https://example.com/auth/csrfToken", {
                method: "GET",
                headers: {
                    Cookie: setCookie("__Host-aura-auth.csrf_token", csrfToken),
                },
            })
        )
        expect(await refetch.json()).toEqual({ csrfToken: csrfToken })

        expect(response.headers).toHaveValidSecurityHeaders({ "content-type": "application/json" })
        expect(response.headers).toHaveValidSetCookies([
            expect.objectContaining({
                name: "__Host-aura-auth.csrf_token",
                value: csrfToken,
                httpOnly: true,
                secure: true,
                sameSite: "strict",
            }),
        ])
    })

    test("generates a new CSRF token if the cookie is invalid", async () => {
        const invalidCookie = "invalidToken|invalidHash"

        const response = await GET(
            new Request("https://example.com/auth/csrfToken", {
                method: "GET",
                headers: {
                    Cookie: setCookie("__Host-aura-auth.csrf_token", invalidCookie),
                },
            })
        )
        expect(await response.json()).not.toEqual({ csrfToken: invalidCookie })

        expect(response.headers).toHaveValidSecurityHeaders({ "content-type": "application/json" })
        expect(response.headers).toHaveValidSetCookies([
            expect.objectContaining({
                name: "__Host-aura-auth.csrf_token",
                value: expect.any(String),
                httpOnly: true,
                secure: true,
                sameSite: "strict",
            }),
        ])
    })

    test("generate a CSRF token in a http connection", async () => {
        const response = await GET(new Request("http://example.com/auth/csrfToken"))
        expect(await response.json()).toEqual({ csrfToken: expect.any(String) })

        expect(response.headers).toHaveValidSecurityHeaders({ "content-type": "application/json" })
        expect(response.headers).toHaveValidSetCookies([
            expect.objectContaining({
                name: "__Host-aura-auth.csrf_token",
                value: expect.any(String),
                httpOnly: true,
                secure: true,
                sameSite: "strict",
            }),
        ])
    })
})
