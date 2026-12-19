import { createRateLimiter, type RateLimiterRule } from "@aura-stack/rate-limiter"
import type { RateLimiterConfig } from "@/@types/config.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"

export const createRateLimiterInstance = (config?: RateLimiterConfig, useProxyHeaders: boolean = false) => {
    const getLimitKey = (request: Request, action: string): string => {
        const ip = useProxyHeaders
            ? (request.headers.get("cf-connecting-ip") ??
              request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
              request.headers.get("x-real-ip") ??
              request.headers.get("true-client-ip") ??
              request.headers.get("x-client-ip") ??
              request.headers.get("x-cluster-client-ip") ??
              request.headers.get("x-forwarded") ??
              request.headers.get("forwarded-for") ??
              "anon")
            : (request.headers.get("remote-addr") ?? "anon")
        return `rl:${action}:${ip}`
    }
    return createRateLimiter<RateLimiterConfig>({
        rules: {
            signIn: {
                algorithm: "sliding-window",
                limit: 10,
                windowMs: 15 * 60 * 1000,
                keyGenerator: (request) => getLimitKey(request, "signIn"),
                ...config?.signIn,
            } as RateLimiterRule,
            signInCredentials: {
                algorithm: "sliding-window",
                limit: 8,
                windowMs: 15 * 60 * 1000,
                keyGenerator: (request) => getLimitKey(request, "signInCredentials"),
                ...config?.signInCredentials,
            } as RateLimiterRule,
            signUp: {
                algorithm: "fixed-window",
                limit: 5,
                windowMs: 60 * 60 * 1000,
                keyGenerator: (request) => getLimitKey(request, "signUp"),
                ...config?.signUp,
            } as RateLimiterRule,
            updateSession: {
                algorithm: "sliding-window",
                limit: 10,
                windowMs: 15 * 60 * 1000,
                keyGenerator: (request) => getLimitKey(request, "updateSession"),
                ...config?.updateSession,
            } as RateLimiterRule,
            getProviderTokens: {
                algorithm: "sliding-window",
                limit: 10,
                windowMs: 15 * 60 * 1000,
                keyGenerator: (request) => getLimitKey(request, "getProviderTokens"),
                ...config?.getProviderTokens,
            } as RateLimiterRule,
            refreshUserInfo: {
                algorithm: "sliding-window",
                limit: 10,
                windowMs: 15 * 60 * 1000,
                keyGenerator: (request) => getLimitKey(request, "refreshUserInfo"),
                ...config?.refreshUserInfo,
            } as RateLimiterRule,
            revokeToken: {
                algorithm: "sliding-window",
                limit: 10,
                windowMs: 15 * 60 * 1000,
                keyGenerator: (request) => getLimitKey(request, "revokeToken"),
                ...config?.revokeToken,
            } as RateLimiterRule,
            isProviderConnected: {
                algorithm: "token-bucket",
                capacity: 10,
                refillRate: 5,
                keyGenerator: (request) => getLimitKey(request, "isProviderConnected"),
                ...config?.isProviderConnected,
            } as RateLimiterRule,
            signOut: {
                algorithm: "fixed-window",
                limit: 5,
                windowMs: 60 * 1000,
                keyGenerator: (request) => getLimitKey(request, "signOut"),
                ...config?.signOut,
            } as RateLimiterRule,
            sendVerificationEmail: {
                algorithm: "fixed-window",
                limit: 5,
                windowMs: 60 * 60 * 1000,
                keyGenerator: (request) => getLimitKey(request, "sendVerificationEmail"),
                ...config?.sendVerificationEmail,
            } as RateLimiterRule,
            verifyEmail: {
                algorithm: "fixed-window",
                limit: 5,
                windowMs: 60 * 60 * 1000,
                keyGenerator: (request) => getLimitKey(request, "verifyEmail"),
                ...config?.verifyEmail,
            } as RateLimiterRule,
            forgotPassword: {
                algorithm: "fixed-window",
                limit: 5,
                windowMs: 60 * 60 * 1000,
                keyGenerator: (request) => getLimitKey(request, "forgotPassword"),
                ...config?.forgotPassword,
            } as RateLimiterRule,
            resetPassword: {
                algorithm: "fixed-window",
                limit: 5,
                windowMs: 60 * 60 * 1000,
                keyGenerator: (request) => getLimitKey(request, "resetPassword"),
                ...config?.resetPassword,
            } as RateLimiterRule,
            changePassword: {
                algorithm: "fixed-window",
                limit: 5,
                windowMs: 60 * 60 * 1000,
                keyGenerator: (request) => getLimitKey(request, "changePassword"),
                ...config?.changePassword,
            } as RateLimiterRule,
            changeEmail: {
                algorithm: "fixed-window",
                limit: 5,
                windowMs: 60 * 60 * 1000,
                keyGenerator: (request) => getLimitKey(request, "changeEmail"),
                ...config?.changeEmail,
            } as RateLimiterRule,
            verifyEmailChange: {
                algorithm: "fixed-window",
                limit: 5,
                windowMs: 60 * 60 * 1000,
                keyGenerator: (request) => getLimitKey(request, "verifyEmailChange"),
                ...config?.verifyEmailChange,
            } as RateLimiterRule,
            cancelEmailChange: {
                algorithm: "fixed-window",
                limit: 5,
                windowMs: 60 * 60 * 1000,
                keyGenerator: (request) => getLimitKey(request, "cancelEmailChange"),
                ...config?.cancelEmailChange,
            } as RateLimiterRule,
            sendMagicLink: {
                algorithm: "fixed-window",
                limit: 5,
                windowMs: 60 * 60 * 1000,
                keyGenerator: (request) => getLimitKey(request, "sendMagicLink"),
                ...config?.sendMagicLink,
            } as RateLimiterRule,
            verifyMagicLink: {
                algorithm: "fixed-window",
                limit: 5,
                windowMs: 60 * 60 * 1000,
                keyGenerator: (request) => getLimitKey(request, "verifyMagicLink"),
                ...config?.verifyMagicLink,
            } as RateLimiterRule,
            oauthCallback: {
                algorithm: "fixed-window",
                limit: 5,
                windowMs: 60 * 60 * 1000,
                keyGenerator: (request) => getLimitKey(request, "oauthCallback"),
                ...config?.oauthCallback,
            } as RateLimiterRule,
        },
    })
}

const defaultValues = (action: keyof RateLimiterConfig) => {
    switch (action) {
        case "oauthCallback":
        case "revokeToken":
            return {}
        case "getProviderTokens":
            return { tokens: null }
        case "refreshUserInfo":
            return { session: null }
        case "signIn":
            return { redirect: false, signInURL: null }
        case "updateSession":
            return { session: null, redirect: false, redirectURL: null }
        case "isProviderConnected":
            return { connected: false }
        default:
            return {
                redirect: false,
                redirectURL: null,
            }
    }
}

/**
 * Should return rateLimit.toResponse() or custom body managed along the package ?
 */
export const verifyRateLimit = async (ctx: RouterGlobalContext, request: Request, action: keyof RateLimiterConfig) => {
    const rateLimit = await ctx.rateLimiters[action].check(request)
    if (!rateLimit.ok) {
        const toResponse = rateLimit.toResponse()
        const values = defaultValues(action)

        const payload = {
            ...values,
            success: false,
            error: { code: "RATE_LIMIT_EXCEEDED", message: "Too many requests." },
        }

        return {
            ...payload,
            headers: toResponse.headers,
            toResponse: () => Response.json(payload, { status: 429, headers: toResponse.headers }),
        }
    }
    return undefined
}
