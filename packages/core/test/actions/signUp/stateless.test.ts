import { describe, test, expect } from "vitest"
import { z } from "zod/v4"
import { createAuth } from "@/createAuth.ts"
import { identitySchema } from "@/identity/zod.ts"
import { getSetCookie } from "@/shared/http/cookie.ts"
import { sessionPayload } from "@test/setup/presets.ts"
import { CSRF_TOKEN, jose, POST } from "@test/setup/auth.ts"

describe("signUp API", async () => {
    const headers = {
        "Content-Type": "application/json",
        "X-CSRF-Token": CSRF_TOKEN,
        Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; Secure; HttpOnly; SameSite=Strict; Path=/`,
    }

    test("success signUp flow", async () => {
        const response = await POST(
            new Request("https://example.com/auth/signUp", {
                method: "POST",
                headers,
                body: JSON.stringify(sessionPayload),
            })
        )

        expect(response.status).toBe(200)
        expect(await response.json()).toEqual({
            success: true,
            redirect: false,
            redirectURL: null,
        })
        const decodedToken = await jose.decodeJWT(getSetCookie(response, "__Secure-aura-auth.session_token")!)
        expect(decodedToken).toMatchObject(sessionPayload)
    })

    test("invalid signUp.onCreateUser return", async () => {
        const { handlers } = createAuth({
            signUp: {
                onCreateUser: () => null,
            },
        })

        const response = await handlers.POST(
            new Request("https://example.com/auth/signUp", {
                method: "POST",
                headers,
                body: JSON.stringify(sessionPayload),
            })
        )
        expect(response.status).toBe(500)
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "USER_CREATION_FAILED",
                message: "Failed to create user account with the provided metadata payload.",
            },
        })
    })

    test("invalid signUp.onCreateUser return with custom schema", async () => {
        const { handlers } = createAuth({
            signUp: {
                schema: z.object({
                    name: z.string(),
                    lastName: z.string(),
                    email: z.string().email(),
                    password: z.string(),
                }),
                onCreateUser: () => null,
            },
        })
        const response = await handlers.POST(
            new Request("https://example.com/auth/signUp", {
                method: "POST",
                headers,
                body: JSON.stringify({
                    name: "John Doe",
                    lastName: "Doe",
                    password: "1234567890",
                }),
            })
        )
        expect(response.status).toBe(422)
        expect(await response.json()).toEqual({
            type: "VALIDATION",
            code: "UNPROCESSABLE_ENTITY",
            message: "The request body or parameter schema layout contains input format errors.",
            details: {
                email: {
                    code: "invalid_type",
                    message: "Invalid input: expected string, received undefined",
                },
            },
        })
    })

    test("valid signUp.onCreateUser return with custom schema", async () => {
        const { handlers } = createAuth({
            signUp: {
                schema: z.object({
                    name: z.string(),
                    lastName: z.string(),
                    email: z.string().email(),
                    password: z.string(),
                }),
                onCreateUser: ({ payload }) => ({
                    sub: "1234567890",
                    email: payload.email,
                    name: payload.name,
                    image: "https://example.com/image.jpg",
                }),
            },
        })

        const response = await handlers.POST(
            new Request("https://example.com/auth/signUp", {
                method: "POST",
                headers,
                body: JSON.stringify({
                    name: "John Doe",
                    lastName: "Doe",
                    email: "john@example.com",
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
        const decodedToken = await jose.decodeJWT(getSetCookie(response, "__Secure-aura-auth.session_token")!)
        expect(decodedToken).toMatchObject({
            sub: "1234567890",
            name: "John Doe",
            email: "john@example.com",
            image: "https://example.com/image.jpg",
        })
    })

    test("valid signUp.onCreateUser return with custom schema and identity.schema", async () => {
        const { handlers } = createAuth({
            identity: {
                // @ts-ignore @todo fix this type issue
                schema: identitySchema.extend({
                    role: z.string(),
                }),
            },
            signUp: {
                schema: z.object({
                    name: z.string(),
                    lastName: z.string(),
                    email: z.string().email(),
                    password: z.string(),
                }),
                onCreateUser: ({ payload }) => ({
                    sub: "1234567890",
                    email: payload.email,
                    name: payload.name,
                    image: "https://example.com/image.jpg",
                    role: "user",
                }),
            },
        })

        const response = await handlers.POST(
            new Request("https://example.com/auth/signUp", {
                method: "POST",
                headers,
                body: JSON.stringify({
                    name: "John Doe",
                    lastName: "Doe",
                    email: "john@example.com",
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
        const decodedToken = await jose.decodeJWT(getSetCookie(response, "__Secure-aura-auth.session_token")!)
        expect(decodedToken).toMatchObject({
            sub: "1234567890",
            name: "John Doe",
            email: "john@example.com",
            image: "https://example.com/image.jpg",
            role: "user",
        })
    })

    test("missing csrfToken cookie", async () => {
        const response = await POST(
            new Request("https://example.com/auth/signUp", {
                method: "POST",
                headers: {},
                body: JSON.stringify(sessionPayload),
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
            new Request("https://example.com/auth/signUp", {
                method: "POST",
                headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
                body: JSON.stringify(sessionPayload),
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
            new Request("https://example.com/auth/signUp", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": "invalid-csrf-token",
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
                body: JSON.stringify(sessionPayload),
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
})
