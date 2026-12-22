import { AuraAuthError, isAuraAuthError } from "@/shared/errors/aura-error.ts"
import type { InternalLogger } from "@/@types/internal.ts"
import type { LOG_MESSAGES } from "@/shared/logger/catalog.ts"

export const handleApiError = (error: unknown, defaultCode: string, defaultMessage: string, defaultStatus = 400) => {
    let code = defaultCode
    let message = defaultMessage
    let statusCode = defaultStatus
    if (isAuraAuthError(error)) {
        code = error.code
        message = error.userMessage
        statusCode = error.statusCode
    }
    return { code, message, errors: { code, message }, statusCode }
}

export const errorToLogMessage = (error: unknown, key: keyof typeof LOG_MESSAGES, logger: InternalLogger) => {
    const isAuthError = isAuraAuthError(error)
    const errorType = isAuthError
        ? "AuraAuthError"
        : error instanceof Error
          ? "Error"
          : typeof error === "string"
            ? "ThrownString"
            : "UnknownError"

    logger(key, {
        error_type: errorType,
        error_code: isAuthError ? error.code : "UNKNOWN_ERROR",
        error_message: isAuthError
            ? "An authentication error occurred"
            : error instanceof Error
              ? "An unexpected error occurred"
              : typeof error === "string"
                ? "A non-Error value was thrown"
                : "An unknown error occurred",
    })
}
