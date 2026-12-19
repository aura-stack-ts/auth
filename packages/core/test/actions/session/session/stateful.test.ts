import { describe, test, expect, vi } from "vitest"
import { createHash } from "@/exports/crypto.ts"
import { sessionPayload } from "@test/setup/presets.ts"
import { authInstance, jose } from "@test/setup/auth.ts"
import { createSchemaRegistry } from "@/shared/identity-registry.ts"
import { sessionEntityWithUser, userEntity } from "@test/setup/entities.ts"

describe("sessionAction", () => {
    const { encodeJWT } = jose

    test("sessionToken cookie not found", async () => {
        const registry = createSchemaRegistry({})
        const module = await import("@/shared/identity-registry.ts")

        const spy = vi.spyOn(registry, "parse")
        vi.spyOn(module, "createSchemaRegistry").mockReturnValue(registry)

        const revokeSessionMock = vi.fn()
        const sessionByTokenMock = vi.fn().mockResolvedValue(sessionEntityWithUser)

        const { handlers } = authInstance({
            getSessionByToken: sessionByTokenMock,
            revokeSession: revokeSessionMock,
        })
        const request = await handlers.GET(new Request("https://example.com/auth/session"))
        expect(request.status).toBe(401)
        expect(await request.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "SESSION_MISSING",
                message: "The session is missing. Please sign in again.",
            },
        })

        expect(spy).not.toHaveBeenCalled()
        expect(revokeSessionMock).not.toHaveBeenCalled()
        expect(sessionByTokenMock).not.toHaveBeenCalled()
    })

    test("invalid sessionToken cookie", async () => {
        vi.stubEnv("NODE_ENV", "production")

        const registry = createSchemaRegistry({})
        const module = await import("@/shared/identity-registry.ts")

        const spy = vi.spyOn(registry, "parse")
        vi.spyOn(module, "createSchemaRegistry").mockReturnValue(registry)

        const revokeSessionMock = vi.fn()
        const sessionByTokenMock = vi.fn().mockResolvedValue(sessionEntityWithUser)

        const { authInstance } = await import("@test/setup/auth.ts")

        const { handlers } = authInstance({
            revokeSession: revokeSessionMock,
            getSessionByToken: sessionByTokenMock,
        })

        const request = await handlers.GET(
            new Request("https://example.com/auth/session", {
                headers: {
                    Cookie: "aura-auth.session_token=invalidtoken",
                },
            })
        )
        expect(request.status).toBe(401)
        expect(await request.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "SESSION_MISSING",
                message: "The session is missing. Please sign in again.",
            },
        })

        expect(spy).not.toHaveBeenCalled()
        expect(revokeSessionMock).not.toHaveBeenCalled()
        expect(sessionByTokenMock).not.toHaveBeenCalled()
    })

    test("valid sessionToken cookie with correct version", async () => {
        vi.stubEnv("NODE_ENV", "production")

        const registry = createSchemaRegistry({})
        const module = await import("@/shared/identity-registry.ts")

        const spy = vi.spyOn(registry, "parse")
        vi.spyOn(module, "createSchemaRegistry").mockReturnValue(registry)

        const revokeSessionMock = vi.fn()
        const sessionByTokenMock = vi.fn().mockResolvedValue(sessionEntityWithUser)

        const { authInstance } = await import("@test/setup/auth.ts")

        const { handlers } = authInstance({
            revokeSession: revokeSessionMock,
            getSessionByToken: sessionByTokenMock,
        })

        const request = await handlers.GET(
            new Request("https://example.com/auth/session", {
                headers: {
                    Cookie: `__Secure-aura-auth.session_token=valid-token-hash`,
                },
            })
        )
        expect(request.status).toBe(200)
        expect(await request.json()).toEqual({
            success: true,
            session: {
                user: {
                    ...sessionPayload,
                    sub: "user-123",
                },
                expires: expect.any(String),
            },
        })

        const hash = await createHash("valid-token-hash")
        expect(sessionByTokenMock).toHaveBeenCalledWith(hash)
        expect(sessionByTokenMock).toHaveReturnedWith(Promise.resolve(sessionEntityWithUser))
        expect(revokeSessionMock).not.toHaveBeenCalled()
        const { attributes, ...spreadUser } = userEntity
        expect(spy).toHaveBeenCalledWith({ ...spreadUser, ...attributes, sub: userEntity.id }, "SESSION_SCHEMA_PARSER_FAILED")
    })

    test("valid sessionToken cookie in insecure connection", async () => {
        vi.stubEnv("NODE_ENV", "production")

        const registry = createSchemaRegistry({})
        const module = await import("@/shared/identity-registry.ts")

        const spy = vi.spyOn(registry, "parse")
        vi.spyOn(module, "createSchemaRegistry").mockReturnValue(registry)

        const revokeSessionMock = vi.fn()
        const sessionByTokenMock = vi.fn().mockResolvedValue(sessionEntityWithUser)

        const { authInstance } = await import("@test/setup/auth.ts")

        const { handlers } = authInstance({
            revokeSession: revokeSessionMock,
            getSessionByToken: sessionByTokenMock,
        })

        const request = await handlers.GET(
            new Request("https://example.com/auth/session", {
                headers: {
                    Cookie: `__Secure-aura-auth.session_token=valid-token-hash`,
                },
            })
        )
        expect(request.status).toBe(200)
        expect(await request.json()).toMatchObject({
            success: true,
            session: {
                user: {
                    ...sessionPayload,
                    sub: "user-123",
                },
                expires: expect.any(String),
            },
        })

        const hash = await createHash("valid-token-hash")
        expect(sessionByTokenMock).toHaveBeenCalledWith(hash)
        expect(sessionByTokenMock).toHaveReturnedWith(Promise.resolve(sessionEntityWithUser))
        expect(revokeSessionMock).not.toHaveBeenCalled()
        const { attributes, ...spreadUser } = userEntity
        expect(spy).toHaveBeenCalledWith({ ...spreadUser, ...attributes, sub: userEntity.id }, "SESSION_SCHEMA_PARSER_FAILED")
    })

    test("expired sessionToken cookie", async () => {
        vi.stubEnv("NODE_ENV", "production")

        const registry = createSchemaRegistry({})
        const module = await import("@/shared/identity-registry.ts")

        const spy = vi.spyOn(registry, "parse")
        vi.spyOn(module, "createSchemaRegistry").mockReturnValue(registry)

        const revokeSessionMock = vi.fn()
        const sessionByTokenMock = vi.fn().mockResolvedValue({
            ...sessionEntityWithUser,
            expiresAt: new Date(Date.now() / 1000 - 3600),
        })

        const { authInstance } = await import("@test/setup/auth.ts")

        const { handlers } = authInstance({
            revokeSession: revokeSessionMock,
            getSessionByToken: sessionByTokenMock,
        })
        const request = await handlers.GET(
            new Request("https://example.com/auth/session", {
                headers: {
                    Cookie: `__Secure-aura-auth.session_token=expired-token-hash`,
                },
            })
        )
        expect(request.status).toBe(401)
        expect(await request.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "SESSION_EXPIRED",
                message: "Your session has expired. Please sign in again.",
            },
        })

        const hash = await createHash("expired-token-hash")
        expect(sessionByTokenMock).toHaveBeenCalledWith(hash)
        expect(revokeSessionMock).toHaveBeenCalledWith("session-123", "user_logout")
        expect(spy).not.toHaveBeenCalled()
    })

    test("verify cache control headers are set", async () => {
        const { handlers } = authInstance({})
        const request = await handlers.GET(
            new Request("https://example.com/auth/session", {
                headers: {
                    Cookie: `__Secure-aura-auth.session_token=valid-token-hash`,
                },
            })
        )
        const headers = request.headers
        expect(headers.get("Cache-Control")).toBe("no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0")
        expect(headers.get("Pragma")).toBe("no-cache")
        expect(headers.get("Expires")).toBe("0")
        expect(headers.get("Vary")).toBe("Cookie")
    })

    test("invalid access from http", async () => {
        vi.stubEnv("NODE_ENV", "production")

        const registry = createSchemaRegistry({})
        const module = await import("@/shared/identity-registry.ts")

        const spy = vi.spyOn(registry, "parse")
        vi.spyOn(module, "createSchemaRegistry").mockReturnValue(registry)

        const revokeSessionMock = vi.fn()
        const sessionByTokenMock = vi.fn().mockResolvedValue(sessionEntityWithUser)

        const { authInstance } = await import("@test/setup/auth.ts")

        const { handlers } = authInstance({
            revokeSession: revokeSessionMock,
            getSessionByToken: sessionByTokenMock,
        })

        const request = await handlers.GET(
            new Request("https://example.com/auth/session", {
                headers: {
                    Cookie: `aura-auth.session_token=valid-token-hash`,
                },
            })
        )
        expect(request.status).toBe(401)
        expect(await request.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "SESSION_MISSING",
                message: "The session is missing. Please sign in again.",
            },
        })

        expect(sessionByTokenMock).not.toHaveBeenCalled()
        expect(revokeSessionMock).not.toHaveBeenCalled()
        expect(spy).not.toHaveBeenCalled()
    })

    test("invalid access from https", async () => {
        vi.stubEnv("NODE_ENV", "production")

        const registry = createSchemaRegistry({})
        const module = await import("@/shared/identity-registry.ts")

        const spy = vi.spyOn(registry, "parse")
        vi.spyOn(module, "createSchemaRegistry").mockReturnValue(registry)

        const revokeSessionMock = vi.fn()
        const sessionByTokenMock = vi.fn().mockResolvedValue(sessionEntityWithUser)

        const { authInstance } = await import("@test/setup/auth.ts")

        const { handlers } = authInstance({
            revokeSession: revokeSessionMock,
            getSessionByToken: sessionByTokenMock,
        })
        const sessionToken = await encodeJWT(sessionPayload)
        const request = await handlers.GET(
            new Request("https://example.com/auth/session", {
                headers: {
                    Cookie: `aura-auth.session_token=${sessionToken}`,
                },
            })
        )
        expect(request.status).toBe(401)
        expect(await request.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "SESSION_MISSING",
                message: "The session is missing. Please sign in again.",
            },
        })

        expect(sessionByTokenMock).not.toHaveBeenCalled()
        expect(revokeSessionMock).not.toHaveBeenCalled()
        expect(spy).not.toHaveBeenCalled()
    })
})
