import { isObject, isTrue } from "@/shared/assert.ts"
import { createSecretValue } from "@/exports/crypto.ts"
import { LOG_MESSAGES } from "@/shared/logger/catalog.ts"
import { getEnv, getEnvBoolean } from "@/shared/utils/get-env.ts"
import type { InternalLogger } from "@/@types/internal.ts"
import type { Identities, SchemaTypes } from "@/identity/index.ts"
import type { AuthConfig, Logger, LogLevel, LogEntry } from "@/@types/index.ts"

export const createLogEntry = <T extends keyof typeof LOG_MESSAGES>(key: T, metadata?: LogEntry["metadata"]): LogEntry => {
    const message = LOG_MESSAGES[key]
    return {
        ...message,
        id: createSecretValue(8),
        timestamp: new Date().toISOString(),
        event: key,
        metadata: { ...metadata },
    }
}

const LEVEL_RANK = {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3,
} as const

const shouldLog = (configured: LogLevel, eventLevel: LogLevel): boolean => LEVEL_RANK[eventLevel] >= LEVEL_RANK[configured]
const isValidLogLevel = (value: string | undefined): value is LogLevel => value !== undefined && Object.hasOwn(LEVEL_RANK, value)

const logMessage = (log: LogEntry) => {
    console.log(`${log.id} ${log.timestamp} ${log.level} ${log.event} - ${log.message} ${JSON.stringify(log.metadata)}`)
}

export const createLogger = (logger?: Required<Logger>): InternalLogger => {
    if (!logger) return (() => {}) as unknown as InternalLogger
    const { level, log } = logger

    return <T extends keyof typeof LOG_MESSAGES>(key: T, metadata?: LogEntry["metadata"]) => {
        const entry = createLogEntry(key, metadata)
        if (shouldLog(level, entry.level)) {
            log(entry)
        }
        return entry
    }
}

export const getLoggerConfig = <Identity extends Identities, SignUpSchema extends SchemaTypes>(
    config?: AuthConfig<Identity, SignUpSchema>
) => {
    const envLevel = getEnv("LOG_LEVEL")
    const debug = getEnvBoolean("DEBUG")
    const configuredLogger = config?.logger

    const hasCustomLogger = isObject(configuredLogger)
    const hasDefaultLogger = isTrue(configuredLogger)

    if (getEnv("DEBUG") === "false") {
        return (() => {}) as unknown as InternalLogger
    }

    if (!debug && !envLevel && !hasCustomLogger && !hasDefaultLogger) {
        return (() => {}) as unknown as InternalLogger
    }

    const level: LogLevel =
        debug === true
            ? "debug"
            : isValidLogLevel(envLevel)
              ? envLevel
              : hasCustomLogger && isValidLogLevel(configuredLogger.level)
                ? configuredLogger.level
                : hasDefaultLogger
                  ? "debug"
                  : "error"

    const log = hasCustomLogger ? (configuredLogger.log ?? logMessage) : logMessage
    return createLogger({ level, log })
}
