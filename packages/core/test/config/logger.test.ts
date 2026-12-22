import { describe, expect, vi, test } from "vitest"
import { getLoggerConfig } from "@/config/get-logger.ts"
import type { Logger } from "@/@types/index.ts"

describe("getLoggerConfig", () => {
    test("logger with disabled logger", () => {
        const log = vi.spyOn(console, "log")
        const logger = getLoggerConfig()

        logger("ACCESS_TOKEN_ERROR")
        expect(log).not.toHaveBeenCalled()
    })

    test("logger with enabled logger", () => {
        const log = vi.spyOn(console, "log")
        const logger = getLoggerConfig({ logger: true })

        logger("SIGN_IN_CREDENTIALS_INITIATED")
        expect(log).toHaveBeenCalledWith(expect.stringContaining("debug SIGN_IN_CREDENTIALS_INITIATED"))
    })

    test("logger with enabled logger and DEBUG env var set to false", () => {
        vi.stubEnv("DEBUG", "false")
        const log = vi.spyOn(console, "log")

        const logger = getLoggerConfig({ logger: true })
        logger("ACCESS_TOKEN_ERROR")
        expect(log).not.toHaveBeenCalled()
    })

    test("logger with enabled logger and DEBUG env var set to true", () => {
        vi.stubEnv("DEBUG", "true")
        const log = vi.spyOn(console, "log")

        const logger = getLoggerConfig({ logger: false })
        logger("ACCESS_TOKEN_ERROR")
        expect(log).toHaveBeenCalled()
    })

    test("logger with DEBUG env var set to true", () => {
        vi.stubEnv("DEBUG", "true")
        const log = vi.spyOn(console, "log")

        const logger = getLoggerConfig()
        expect(logger).toBeInstanceOf(Function)

        logger("POTENTIAL_OPEN_REDIRECT_ATTACK_DETECTED")
        expect(log).toHaveBeenCalled()
    })

    test("logger with LOG_LEVEL env var set to info", () => {
        vi.stubEnv("LOG_LEVEL", "info")
        const log = vi.spyOn(console, "log")

        const logger = getLoggerConfig({ logger: { log } })
        expect(logger).toBeInstanceOf(Function)

        logger("SIGN_UP_SUCCESS")
        expect(log).toHaveBeenCalledWith(
            expect.objectContaining({
                level: "info",
            })
        )
    })

    test("logger with DEBUG and LOG_LEVEL env vars set", () => {
        vi.stubEnv("DEBUG", "true")
        vi.stubEnv("LOG_LEVEL", "error")
        const log = vi.spyOn(console, "log")

        const logger = getLoggerConfig()
        expect(logger).toBeInstanceOf(Function)

        logger("POTENTIAL_OPEN_REDIRECT_ATTACK_DETECTED")
        expect(log).toHaveBeenCalled()
    })

    test("logger with enabled logger and DEBUG and LOG_LEVEL env vars set", () => {
        vi.stubEnv("DEBUG", "true")
        vi.stubEnv("LOG_LEVEL", "error")
        const log = vi.spyOn(console, "log")

        const logger = getLoggerConfig({ logger: { level: "warn" } })
        expect(logger).toBeInstanceOf(Function)

        logger("POTENTIAL_OPEN_REDIRECT_ATTACK_DETECTED")
        expect(log).toHaveBeenCalled()
    })

    test("preserves the custom callback when DEBUG enables environment logging", () => {
        vi.stubEnv("DEBUG", "true")
        const log = vi.fn()
        const logger = getLoggerConfig({ logger: { level: "error", log } })

        logger("SIGN_IN_CREDENTIALS_INITIATED")

        expect(log).toHaveBeenCalledWith(expect.objectContaining({ level: "debug" }))
    })

    test("preserves the custom callback when LOG_LEVEL overrides the logger threshold", () => {
        vi.stubEnv("LOG_LEVEL", "info")
        const log = vi.fn()
        const logger = getLoggerConfig({ logger: { level: "error", log } })

        logger("SIGN_UP_SUCCESS")

        expect(log).toHaveBeenCalledWith(expect.objectContaining({ level: "info" }))
    })

    test("logger with LOG_LEVEL env var and without logger enabled", () => {
        vi.stubEnv("LOG_LEVEL", "warn")
        const log = vi.spyOn(console, "log")

        const logger = getLoggerConfig()
        expect(logger).toBeInstanceOf(Function)

        logger("OPEN_REDIRECT_ATTACK")
        expect(log).toHaveBeenCalled()
    })

    test("logger with no logger or log level configured", () => {
        const log = vi.spyOn(console, "log")

        const logger = getLoggerConfig()
        logger("OPEN_REDIRECT_ATTACK")
        expect(log).not.toHaveBeenCalled()
    })

    test("logger with custom logger", () => {
        const log = vi.fn()

        const customLogger: Logger = {
            level: "error",
            log,
        }
        const logger = getLoggerConfig({ logger: customLogger })

        logger("AUTH_SESSION_INVALID")
        expect(log).not.toHaveBeenCalled()

        logger("SERVER_ERROR", { userId: 1 })
        expect(log).toHaveBeenCalledWith(
            expect.objectContaining({
                level: "error",
                metadata: { userId: 1 },
            })
        )
    })
})
