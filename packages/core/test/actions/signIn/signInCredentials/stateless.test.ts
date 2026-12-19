import { describe, test, expect } from "vitest"
import { createAuth } from "@/createAuth.ts"
import { getSetCookie } from "@/shared/http/cookie.ts"
import { CSRF_TOKEN, jose, POST } from "@test/setup/auth.ts"

describe("signInCredentials action", async () => {
    const headers = {
        "Content-Type": "application/json",
        "X-CSRF-Token": CSRF_TOKEN,
        Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
    }

    test("success signIn flow", async () => {
        const response = await POST(
            new Request("https://example.com/auth/signIn/credentials", {
                method: "POST",
                headers: {
                    ...headers,
                    "Set-Cookie": "initial-provider-cookie=initial; Path=/",
                },
                body: JSON.stringify({
                    username: "johndoe",
                    password: "1234567890",
                }),
            })
        )
        expect(response.status).toBe(200)
        expect(await response.json()).toEqual({
            success: true,
            redirect: false,
            redirectURL: null,
        })
        const decodedToken = await jose.decodeJWT(getSetCookie(response.headers, "__Secure-aura-auth.session_token")!)
        expect(decodedToken).toMatchObject({
            sub: "1234567890",
            email: "johndoe@example.com",
            name: "johndoe",
            image: "https://example.com/image.jpg",
        })
    })

    test("invalid CSRF token", async () => {
        const response = await POST(
            new Request("http://localhost:3000/auth/signIn/credentials", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    username: "johndoe",
                    password: "1234567890",
                }),
            })
        )
        expect(response.status).toBe(403)
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "CSRF_DOUBLE_SUBMIT_FAILED",
                message: "The CSRF header is missing. Please refresh and try again.",
            },
        })
    })

    test("missing X-CSRF-Token header", async () => {
        const response = await POST(
            new Request("http://localhost:3000/auth/signIn/credentials", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
                body: JSON.stringify({
                    username: "johndoe",
                    password: "1234567890",
                }),
            })
        )
        expect(response.status).toBe(403)
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "CSRF_DOUBLE_SUBMIT_FAILED",
                message: "The CSRF header is missing. Please refresh and try again.",
            },
        })
    })

    test("csrf token mismatch", async () => {
        const response = await POST(
            new Request("http://localhost:3000/auth/signIn/credentials", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-Token": "invalid-token",
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
                body: JSON.stringify({
                    username: "johndoe",
                    password: "1234567890",
                }),
            })
        )
        expect(response.status).toBe(403)
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "CSRF_TOKEN_INVALID",
                message: "Invalid CSRF token. Please refresh and try again.",
            },
        })
    })

    test("invalid credentials", async () => {
        const {
            handlers: { POST },
        } = createAuth({
            credentials: {
                authorize: () => null,
            },
        })
        const response = await POST(
            new Request("https://example.com/auth/signIn/credentials", {
                method: "POST",
                headers,
                body: JSON.stringify({
                    username: "johndoe",
                    password: "wrongpassword",
                }),
            })
        )
        expect(response.status).toBe(401)
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "AUTH_CREDENTIALS_INVALID",
                message: "The user's session couldn't be established with the provided credentials.",
            },
        })
    })

    test("invalid authorize by missing required fields", async () => {
        const {
            handlers: { POST },
        } = createAuth({
            credentials: {
                authorize: () =>
                    ({
                        name: "John Doe",
                        email: "johndoe@example.com",
                    }) as any,
            },
        })
        const response = await POST(
            new Request("https://example.com/auth/signIn/credentials", {
                method: "POST",
                headers,
                body: JSON.stringify({
                    username: "johndoe",
                    password: "1234567890",
                } as any),
            })
        )
        expect(response.status).toBe(500)
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "SCHEMA_PARSER_FAILED",
                message:
                    "An internal schema parsing error occurred. Please verify your schema configuration and validation adapter setup.",
            },
        })
    })

    test("simulate hashing and verification", async () => {
        const {
            jose,
            handlers: { POST },
        } = createAuth({
            credentials: {
                authorize: async (ctx) => {
                    // Simulate password hashing and verification
                    const hash = await ctx.deriveSecret(ctx.credentials.password, "salt")
                    const isVerified = await ctx.verifySecret(ctx.credentials.password, hash)
                    if (!isVerified) return null
                    return {
                        sub: "1234567890-abcdef",
                        name: ctx.credentials.username,
                    }
                },
            },
        })
        const response = await POST(
            new Request("https://example.com/auth/signIn/credentials", {
                method: "POST",
                headers,
                body: JSON.stringify({
                    username: "johndoe",
                    password: "1234567890",
                }),
            })
        )
        expect(response.status).toBe(200)
        const decodedToken = await jose.decodeJWT(getSetCookie(response.headers, "__Secure-aura-auth.session_token")!)
        expect(decodedToken).toMatchObject({
            sub: "1234567890-abcdef",
            name: "johndoe",
        })
        expect(await response.json()).toEqual({
            success: true,
            redirect: false,
            redirectURL: null,
        })
    })
})
