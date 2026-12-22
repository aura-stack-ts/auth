import { isObject } from "@/shared/assert.ts"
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
const isValidLogLevel = (value: string | undefined): value is LogLevel => value !== undefined && value in LEVEL_RANK

export const createLogger = (logger?: Required<Logger>): InternalLogger | undefined => {
    if (!logger) return undefined
    const { level, log } = logger

    return {
        level,
        log<T extends keyof typeof LOG_MESSAGES>(key: T, metadata?: LogEntry["metadata"]) {
            const entry = createLogEntry(key, metadata)
            if (shouldLog(level, entry.level)) {
                log(entry)
            }
            return entry
        },
    }
}

export const createProxyLogger = <Identity extends Identities, SignUpSchema extends SchemaTypes>(
    config?: AuthConfig<Identity, SignUpSchema>
) => {
    const envLevel = getEnv("LOG_LEVEL")
    const debug = getEnvBoolean("DEBUG")
    const configuredLogger = config?.logger

    const logMessage = (log: LogEntry) => {
        console.log(`${log.id} ${log.timestamp} ${log.level} ${log.event} - ${log.message} ${JSON.stringify(log.metadata)}`)
    }

    if (debug || configuredLogger === true || envLevel) {
        return createLogger({ level: isValidLogLevel(envLevel) ? envLevel : "debug", log: logMessage })
    }

    if (isObject(configuredLogger)) {
        return createLogger({
            level: isValidLogLevel(envLevel)
                ? envLevel
                : isValidLogLevel(configuredLogger.level)
                  ? configuredLogger.level
                  : "error",
            log: configuredLogger.log ?? logMessage,
        })
    }
    return undefined
}
