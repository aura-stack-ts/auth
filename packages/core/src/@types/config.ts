import { createJoseInstance } from "@/jose.ts"
import { createAuthAPI } from "@/api/create-api.ts"
import type { RoutePattern } from "@aura-stack/router"
import type { SerializeOptions } from "@aura-stack/router/cookie"
import type { ZodObject } from "zod"
import type { EditableShape } from "@/@types/identity.ts"
import type { ConfigSchema, CredentialsConfigContext, OnCreateUserContext } from "@/@types/internal.ts"
import type { RateLimiterRule, RateLimiterConfig as RaterLimiterBaseConfig } from "@aura-stack/rate-limiter/types"
import type {
    OpenIDProvider,
    BuiltInOAuthProvider,
    Identities,
    SchemaTypes,
    FromShapeToObject,
    Prettify,
    OAuthProviderCredentials,
    JWTKey,
    SessionConfig,
    User,
    Awaitable,
    ZodIdentitySchema,
    LiteralUnion,
} from "@/@types/index.ts"

/**
 * Main configuration interface for Aura Auth.
 * This is the user-facing configuration object passed to `createAuth()`.
 */
export type AuthConfig<
    Identity extends Identities = EditableShape<ZodIdentitySchema>,
    SignUpSchema extends SchemaTypes = ZodObject<any>,
> = {
    /**
     * OAuth providers available in the authentication and authorization flows. It provides a type-inference
     * for the OAuth providers that are supported by Aura Stack Auth; alternatively, you can provide a custom
     * OAuth third-party authorization service by implementing the `OAuthProviderCredentials` interface.
     *
     * Built-in OAuth providers:
     * ```ts
     * oauth: ["github", "google"]
     * ```
     * Custom credentials via factory:
     * ```ts
     * oauth: [github({ clientId: "...", clientSecret: "..." })]
     * ```
     * Custom OAuth providers:
     * ```ts
     * oauth: [
     *   {
     *     id: "oauth-providers",
     *     name: "OAuth",
     *     authorizeURL: "https://example.com/oauth/authorize",
     *     accessToken: "https://example.com/oauth/token",
     *     scope: "profile email",
     *     responseType: "code",
     *     userInfo: "https://example.com/oauth/userinfo",
     *     clientId: process.env.AURA_AUTH_PROVIDER_CLIENT_ID,
     *     clientSecret: process.env.AURA_AUTH_PROVIDER_CLIENT_SECRET,
     *   }
     * ]
     * ```
     */
    // @todo: add type inference for built-in providers
    oauth?: OAuthProvidersConfig<Identity>[]
    /**
     * Cookie options defines the configuration for cookies used in Aura Auth.
     * It includes a prefix for cookie names and flag options to determine
     * the security and scope of the cookies.
     *
     * **⚠️ WARNING:** Ensure that the cookie options are configured correctly to
     * maintain the security and integrity of the authentication process. `Aura Auth`
     * is not responsible for misconfigured cookies that may lead to security vulnerabilities.
     *
     * - prefix: A string prefix to be added to all cookie names, by default "aura-stack".
     * - flag options (This attributes help to define the security level of the cookies):
     *   - secure: Cookies use the __Secure- prefix and are only sent over HTTPS connections.
     *   - host: Cookies use the __Host- prefix and are only sent over HTTPS connections.
     *   - standard: Cookies can be sent over both HTTP and HTTPS connections. (default in development)
     *
     * @see https://httpwg.org/http-extensions/draft-ietf-httpbis-rfc6265bis.html#name-the-__secure-prefix
     * @see https://httpwg.org/http-extensions/draft-ietf-httpbis-rfc6265bis.html#name-the-__host-prefix
     */
    cookies?: Partial<CookieConfig>
    /**
     * Secret used to sign and verify JWT tokens for session and csrf protection.
     * If not provided, it will load from the environment variable `AURA_AUTH_SECRET` or `AUTH_SECRET`, but if it
     * doesn't exist, it will throw an error during the initialization of the Auth module.
     *
     * > It can be a string, a Uint8Array, a CryptoKey, a CryptoKeyPair, or an object containing separate keys for
     * signing and encryption. It depends on the JWT mode and algorithms you choose in the session configuration.
     * The default mode is "sealed" (signing + encryption), so if the secret is a string or Uint8Array, it will derive
     * separate keys for signing and encryption using HKDF, but if you provide a CryptoKeyPair, it will required to
     * pass separate keys for signing and encryption in the `CryptoSecret` format.
     * @example
     * import { createSecretValue } from "@aura-stack/auth/crypto"
     *
     * secret: createSecretValue(32)
     *
     * // For asymmetric keys, generate a key pair and pass the private
     * import { createKeyPair } from "@aura-stack/auth/crypto"
     *
     * const signing = await createKeyPair("RS256", { extractable: true })
     * const encryption = await createKeyPair("RSA-OAEP-256", { extractable: true })
     *
     * secret: {
     *   sign: signing,
     *   encrypt: encryption,
     * }
     */
    secret?: JWTKey
    /**
     * Base URL of the application, used to construct the incoming request's origin.
     * @example
     * baseURL: "https://app.com"
     */
    baseURL?: string
    /**
     * Base path for all authentication routes. Default is `/auth`.
     * @example
     * basePath: "/auth"
     */
    basePath?: `/${string}`
    /**
     * Logger configuration for handling authentication-related logs and errors. It can be set to `true`,
     * `DEBUG=true`, `LOG_LEVEL=debug`, or a custom logger. It implements the syslog format.
     * @example
     * logger: true
     */
    logger?: boolean | Logger
    /**
     * Defines the session management strategy for Aura Auth. It determines how sessions are created, stored, and validated.
     * @example
     * // Stateless JWT strategy (default)
     * session: {
     *   strategy: "jwt",
     *   jwt: {
     *     issuer: "https://auth.example.com",
     *   }
     * }
     *
     * // Database-backed session strategy
     * session: {
     *   strategy: "database",
     *   adapter: prismaAdapter({ client: prismaClient }),
     * }
     */
    session?: SessionConfig
    /**
     * Identity schema configuration for user data validation.
     * Allows you to define a custom Zod schema that will be used to validate:
     * - OAuth provider profile data
     * - Session user data
     * - JWT payload data
     *
     * If not provided, the default `UserIdentity` schema will be used.
     *
     * @example
     * identity: {
     *   schema: z.object({
     *     sub: z.string(),
     *     email: z.string().email(),
     *     name: z.string().optional(),
     *     custom_field: z.string().optional(),
     *   }),
     *   skipValidation: false,
     *   unknownKeys: "strip",
     * }
     */
    identity?: Partial<IdentityConfig<Identity>>
    /**
     * Credentials provider for username/password or similar authentication.
     *
     * @example
     * credentials: {
     *   authorize: async ({ credentials }) => {
     *     // Validate the credentials and return a user object if valid
     *     if (credentials.username === "admin" && credentials.password === "password") {
     *       return { id: "1", name: "Admin User" }
     *     }
     *     return null
     *   }
     * }
     */
    credentials?: CredentialsConfig<Identity>
    /**
     * Configuration for the signUp process, including the schema for validation
     * and required callback for user creation.
     *
     * @example
     * signUp: {
     *   onCreateUser: async ({ payload }) => {
     *     // Create a new user in your database and return the user object
     *     return { id: "2", name: payload.name, email: payload.email }
     *   }
     * }
     */
    signUp?: SignUpConfig<Identity, SignUpSchema>
    /**
     * Rate limiter configuration to protect authentication endpoints from DoS/DDoS attacks.
     *
     * @example
     * rateLimiter: {
     *   signIn: {
     *     algorithm: "fixed-window",
     *     window: 60, // 60 seconds
     *     limit: 5, // 5 requests per window
     *   }
     * }
     */
    rateLimiter?: RateLimiterConfig
    /**
     * Email verification configuration for user accounts. It allows you to define the
     * expiration time for email verification tokens and the callback function to send
     * the verification email.
     * @example
     * emailVerification: {
     *   expiresIn: 3600, // 1 hour
     *   sendVerificationEmail: async ({ email, token, url }) => {
     *     // Send the verification email to the user with the provided token and URL
     *     await sendEmail({
     *       to: email,
     *       subject: "Verify your email",
     *       body: `Please verify your email by clicking the following link: ${url}`,
     *     })
     *   }
     * }
     */
    emailVerification?: EmailVerificationConfig
    /**
     * Password reset configuration. It includes the expiration time and the callback function to send the password reset email.
     * @example
     * passwordReset: {
     *   expiresIn: 3600, // 1 hour
     *   sendPasswordResetEmail: async ({ email, token, url }) => {
     *     // Implement your email sending logic here
     *     await sendEmail({
     *       to: email,
     *       subject: "Password Reset",
     *       html: `<p>Click <a href="${url}">here</a> to reset your password.</p>`,
     *     })
     *   }
     * }
     */
    passwordReset?: PasswordResetConfig
    /**
     * Email change configuration. It includes the expiration time and the callback function to send the email change confirmation email.
     * @example
     * emailChange: {
     *   expiresIn: 3600, // 1 hour
     *   sendEmailChangeConfirmation: async ({ email, newEmail, confirmToken, confirmURL, cancelToken, cancelURL }) => {
     *     // Send a confirmation email to the new address
     *     await sendEmail({
     *       to: newEmail,
     *       subject: "Confirm your new email address",
     *       html: `<p>Click <a href="${confirmURL}">here</a> to confirm your new email address.</p>`,
     *     })
     *
     *     // Send a cancellation email to the current address
     *     await sendEmail({
     *       to: email,
     *       subject: "Email change requested",
     *       html: `<p>If you did not request this, click <a href="${cancelURL}">here</a> to cancel.</p>`,
     *     })
     *   }
     * }
     */
    emailChange?: EmailChangeConfig
    /**
     * Magic links configuration, including expiration time, whether sign-up is allowed,
     * and a callback function to send the verification magic link email.
     *
     * @example
     * magicLinks: {
     *   expiresIn: 3600, // 1 hour
     *   allowSignUp: false,
     *   sendMagicLinkEmail: async ({ email, url }) => {
     *     await sendEmail({
     *       to: email,
     *       subject: "Your Magic Link",
     *       html: `<p>Click <a href="${url}">here</a> to sign in.</p>`,
     *     });
     *   },
     * }
     */
    magicLinks?: MagicLinksConfig
    /**
     * Global fallback redirect destination used when a target redirect URL is untrusted or invalid.
     * Can be overridden per call via the API function or client-side `fallbackRedirectTo` option.
     *
     * @default "/"
     */
    fallbackRedirectTo?: string
} & TrustedProxyHeadersConfig

export type OAuthProvidersConfig<Identity extends Identities> =
    | BuiltInOAuthProvider
    | OAuthProviderCredentials<any, FromShapeToObject<Identity>>
    | OpenIDProvider<any, FromShapeToObject<Identity>>

export type TrustedProxyHeadersConfig =
    | {
          /**
           * Enable trusted proxy headers for scenarios where the application is behind a reverse proxy or load balancer.
           * This setting allows Aura Auth to correctly interpret headers like `X-Forwarded-For` and `X-Forwarded-Proto`
           * to determine the original client IP address and protocol.
           *
           * Default is `false`. Enable this option only if you are certain that your application is behind a trusted proxy.
           * Misconfiguration can lead to security vulnerabilities, such as incorrect handling of secure cookies or
           * inaccurate client IP logging.
           *
           * This value can also be set via environment variable as `AURA_AUTH_TRUSTED_PROXY_HEADERS`
           *
           * @see https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Forwarded-For
           * @see https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Forwarded-Proto
           * @see https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Forwarded
           * @experimental
           */
          trustedProxyHeaders: true | TrustedProxyHeadersSource[]
          /**
           * Defines trusted origins for your application to prevent open redirect attacks.
           * URLs from the Referer header, Origin header, request URL, and redirectTo option
           * are validated against this list before redirecting.
           *
           * - **Exact URL**: `https://example.com` matches only that origin.
           * - **Subdomain wildcard**: `https://*.example.com` matches `https://app.example.com`, `https://api.example.com`, etc.
           *
           * > **⚠️ WARNING:** Ensure that the trusted origins are configured correctly to prevent open redirect vulnerabilities.
           * Only include origins that you control and trust.
           *
           * @example
           * trustedOrigins: ["https://example.com", "https://*.example.com", "http://localhost:3000"]
           *
           * trustedOrigins: async (request) => {
           *   const origin = new URL(request.url).origin
           *   return [origin, "https://admin.example.com"]
           * }
           */
          trustedOrigins: TrustedOrigins
      }
    | {
          /**
           * Enable trusted proxy headers for scenarios where the application is behind a reverse proxy or load balancer.
           * This setting allows Aura Auth to correctly interpret headers like `X-Forwarded-For` and `X-Forwarded-Proto`
           * to determine the original client IP address and protocol.
           *
           * Default is `false`. Enable this option only if you are certain that your application is behind a trusted proxy.
           * Misconfiguration can lead to security vulnerabilities, such as incorrect handling of secure cookies or
           * inaccurate client IP logging.
           *
           * This value can also be set via environment variable as `AURA_AUTH_TRUSTED_PROXY_HEADERS`
           *
           * @see https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Forwarded-For
           * @see https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Forwarded-Proto
           * @see https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Forwarded
           * @experimental
           */
          trustedProxyHeaders?: false
          /**
           * Defines trusted origins for your application to prevent open redirect attacks.
           * URLs from the Referer header, Origin header, request URL, and redirectTo option
           * are validated against this list before redirecting.
           *
           * - **Exact URL**: `https://example.com` matches only that origin.
           * - **Subdomain wildcard**: `https://*.example.com` matches `https://app.example.com`, `https://api.example.com`, etc.
           *
           * > **⚠️ WARNING:** Ensure that the trusted origins are configured correctly to prevent open redirect vulnerabilities.
           * Only include origins that you control and trust.
           *
           * @example
           * trustedOrigins: ["https://example.com", "https://*.example.com", "http://localhost:3000"]
           *
           * trustedOrigins: async (request) => {
           *   const origin = new URL(request.url).origin
           *   return [origin, "https://admin.example.com"]
           * }
           *
           */
          trustedOrigins?: TrustedOrigins
      }

/**
 * Cookie type with __Secure- prefix, must be Secure.
 * @see https://httpwg.org/http-extensions/draft-ietf-httpbis-rfc6265bis.html#name-the-__secure-prefix
 */
export type SecureCookie = { strategy: "secure" } & Prettify<Omit<SerializeOptions, "secure" | "encode">>

/**
 * Cookie type with __Host- prefix, must be Secure, Path=/, no Domain attribute.
 * @see https://httpwg.org/http-extensions/draft-ietf-httpbis-rfc6265bis.html#name-the-__host-prefix
 */
export type HostCookie = { strategy: "host" } & Prettify<Omit<SerializeOptions, "secure" | "path" | "domain" | "encode">>

/**
 * Standard cookie type without security prefixes.
 * Can be sent over both HTTP and HTTPS connections (default in development).
 */
export type StandardCookie = { strategy?: "standard" } & Prettify<Omit<SerializeOptions, "encode">>

/**
 * Union type for cookie options based on the specified strategy.
 * - `secure`: Cookies are only sent over HTTPS connections
 * - `host`: Cookies use the __Host- prefix and are only sent over HTTPS connections
 * - `standard`: Cookies can be sent over both HTTP and HTTPS connections (default in development)
 */
export type CookieStrategyAttributes = StandardCookie | SecureCookie | HostCookie

/**
 * Names of cookies used by Aura Auth for session management and OAuth flows.
 * - `sessionToken`: User session JWT
 * - `csrfToken`: CSRF protection token
 * - `state`: OAuth state parameter for CSRF protection
 * - `codeVerifier`: PKCE code verifier for authorization code flow
 * - `redirectURI`: OAuth callback URI
 * - `redirectTo`: Post-authentication redirect path
 */
export type CookieName =
    | "sessionToken"
    | "csrfToken"
    | "state"
    | "codeVerifier"
    | "redirectTo"
    | "redirectURI"
    | "nonce"
    | "accessToken"

/** Resolved cookie names and serialization attributes for each logical auth cookie. */
export type CookieStoreConfig = Record<CookieName, { name?: string; attributes?: CookieStrategyAttributes }>

export interface CookieConfig {
    /**
     * Prefix to be added to all cookie names. By default "aura-stack".
     */
    prefix?: string
    /**
     * Overrides for individual cookie configurations.
     * @see {@link CookieStoreConfig} for the structure of each cookie configuration.
     */
    overrides?: Partial<CookieStoreConfig>
    /**
     * Controls whether the app emits secure cookies (including the `Secure` attribute
     * and `__Secure-` or `__Host-` cookie prefixes). Configure this carefully based on
     * where the app is mounted and which resources interact with it.
     *
     * @remarks
     * Takes precedence over `trustedOrigins` inference, `BASE_URL`/`baseURL`, and production mode detection.
     *
     * @default undefined
     */
    useSecureCookies?: boolean
}

/**
 * A trusted origin URL or pattern. Supports:
 * - Exact: `https://example.com`
 * - Subdomain wildcard: `https://*.example.com`
 */
export type TrustedOrigins = string[] | ((request: Request) => Awaitable<string[]>)

/**
 * Log level for logger messages.
 */
export type LogLevel = "warn" | "error" | "debug" | "info"

/** Defines the Severity between 0 to 7 */
export type Severity = "emergency" | "alert" | "critical" | "error" | "warning" | "notice" | "info" | "debug"

/**
 * @see https://datatracker.ietf.org/doc/html/rfc5424
 */
export interface SyslogOptions {
    facility: 4 | 10
    severity: Severity
    timestamp?: string
    hostname?: string
    appName?: string
    procId?: string
    msgId: string
    message: string
    structuredData?: Record<string, string | number | boolean>
}

/**
 * Logger function interface for structured logging.
 * Called when errors or warnings occur during authentication flows.
 */
export interface Logger {
    level?: LogLevel
    log?: (args: SyslogOptions) => void
}

/**
 * Programmatic auth API returned with the auth instance: `getSession`, `signIn`, `signInCredentials`, `signOut`, `updateSession`.
 * Each method returns a result object plus `headers` and `toResponse()` for HTTP responses.
 */
export type AuthAPI<DefaultUser extends User = User, SignUpSchema extends SchemaTypes = ZodObject<any>> = ReturnType<
    typeof createAuthAPI<DefaultUser, SignUpSchema>
>

/** JWT and crypto helpers bound to the configured identity schema (sign, verify, claims). */
export type JoseInstance<DefaultUser extends User = User> = ReturnType<typeof createJoseInstance<DefaultUser>>

export interface IdentityConfig<Identity extends Identities> {
    /**
     * Skip schema validation for session data, JWT payloads, and OAuth profiles.
     * This can be useful for performance optimization if you are certain that the
     * data is valid, but it can lead to security vulnerabilities if misused.
     * > ⚠️ WARNING: Use this option with caution.
     */
    skipValidation: boolean
    /**
     * Custom schema validation for user identity data. It supports any Zod, Arktype,
     * Valibot or Typebox schema. Use `createIdentity` helper function to create a schema
     * with the correct shape and inference.
     */
    schema: ConfigSchema<Identity>
    /**
     * Defines how unknown keys are handled during schema validation. It can be set to:
     * - `passthrough`: Unknown keys are allowed and included in the validated data.
     * - `strict`: Unknown keys will cause validation to fail with an error.
     * - `strip`: Unknown keys are removed from the validated data.
     */
    unknownKeys: "passthrough" | "strict" | "strip"
}

/** Payload sent to the credentials sign-in endpoint (username/password flow). */
export interface CredentialsPayload {
    username: string
    password: string
}

/**
 * Interface for the credentials provider.
 */
export interface CredentialsConfig<Identity extends Identities> {
    hash?: (password: string, salt?: string, iterations?: number) => Awaitable<string>
    verify?: (password: string, hashedPassword: string) => Awaitable<boolean>
    /**
     * Authenticates a user using credentials.
     * Must return a User object or the identity type if the identity schema is provided.
     */
    authorize: (ctx: CredentialsConfigContext<CredentialsPayload>) => Awaitable<FromShapeToObject<Identity> | null>
}

export type Handlers = {
    [method in "GET" | "POST" | "PATCH" | "DELETE" | "ALL" | "handle"]: (request: Request) => Promise<Response>
}

/**
 * Public auth instance: programmatic {@link AuthAPI}, {@link JoseInstance}, and HTTP {@link AuthClient} handlers.
 */
export interface AuthInstance<DefaultUser extends User = User, SignUpSchema extends SchemaTypes = ZodObject<any>> {
    /**
     * Programmatic API for authentication actions (getSession, signIn, signOut, etc.) that can be used in server-side contexts or API routes.
     */
    api: AuthAPI<DefaultUser, SignUpSchema>
    /**
     * JOSE helper functions for signin, encryption and verification of JWTs.
     */
    jose: JoseInstance<DefaultUser>
    /**
     * HTTP handlers for mounting on a router or server.
     */
    handlers: Handlers
}

/**
 * Configuration for the signUp process, including the schema for validation
 * and required callback for user creation.
 */
export interface SignUpConfig<
    Identity extends Identities = EditableShape<ZodIdentitySchema>,
    SignUpSchema extends SchemaTypes = ZodObject<any>,
> {
    /**
     * Optional schema for validating the sign-up payload. It supports any
     * Zod, Arktype, Valibot or Typebox schema.
     */
    schema?: SignUpSchema
    /**
     * Callback function that is called when a new user signs up. It receives the validated
     * sign-up payload and must handle the user creation.
     */
    onCreateUser: (context: OnCreateUserContext<SignUpSchema>) => Awaitable<FromShapeToObject<NoInfer<Identity>> | null>
}

/**
 * @todo support custom path
 */
export interface EmailVerificationConfig {
    /**
     * Defines the expiration time for the email verification token in seconds. By default, it is
     * set to 30 minutes (1800 seconds).
     * @example
     * expiresIn: 3600 // 1 hour
     */
    expiresIn?: number
    /**
     * Callback function to send the verification email. It receives the email address, token,
     * and verification URL. You must implement this function to send the email using your
     * preferred email service.
     * @example
     * sendVerificationEmail: async ({ email, token, url }) => {
     *   // Send the verification email to the user with the provided token and URL
     *   await sendEmail({
     *     to: email,
     *     subject: "Verify your email",
     *     body: `Please verify your email by clicking the following link: ${url}`,
     *   })
     * }
     */
    sendVerificationEmail?: (options: { email: string; token: string | null; url: string | null }) => Awaitable<void>
}

export interface PasswordResetConfig {
    /**
     * Defines the path for the password reset endpoint. By default, it is set to `/auth/password-reset`.
     * You can customize this path to match your application's routing structure.
     * @example
     * path: "/auth/reset-password"
     */
    path?: RoutePattern
    /**
     * Defines the expiration time for the password reset token in seconds. By default, it is
     * set to 30 minutes (1800 seconds).
     * @example
     * expiresIn: 3600 // 1 hour
     */
    expiresIn?: number
    /**
     * Callback function to send the password reset email. It receives the email address, token, and reset URL.
     * You must implement this function to send the email using your preferred email service.
     * @example
     * sendPasswordResetEmail: async ({ email, token, url }) => {
     *   // Send the password reset email to the user with the provided token and URL
     *   await sendEmail({
     *     to: email,
     *     subject: "Reset your password",
     *     body: `Click the following link to reset your password: ${url}`,
     *   })
     * }
     */
    sendPasswordResetEmail?: (options: { email: string; token: string | null; url: string | null }) => Awaitable<void>
}

export interface EmailChangeConfig {
    /**
     * Defines the expiration time for the email change verification token in seconds. By default, it is
     * set to 30 minutes (1800 seconds).
     * @example
     * expiresIn: 3600
     */
    expiresIn?: number
    /**
     * Callback function to send the email change verification email. It receives the new email address,
     * token, and verification URL.
     * You must implement this function to send the email using your preferred email service.
     * @example
     * sendEmailChangeVerification: async ({ email, confirmToken, confirmURL }) => {
     *   // Implement your email sending logic here
     *   await sendEmail({
     *     to: email,
     *     subject: "Email Change Verification",
     *     html: `<p>Click <a href="${confirmURL}">here</a> to verify your new email address.</p>`,
     *   })
     * }
     */
    sendEmailChangeVerification?: (options: {
        /**
         * The current email address of the user requesting the change.
         */
        email: string
        /**
         * The new email address that the user wants to change to.
         */
        newEmail: string
        /**
         * The token generated for verifying the email change request. It can be used
         * by `verifyEmailChange` API to confirm the email change.
         * @example
         * confirmToken: "abc123def456ghi789"
         *
         * verifyEmailChange({ token: "abc123def456ghi789" })
         */
        confirmToken: string
        /**
         * The URL that the user should visit to confirm the email change.
         * @example
         * confirmToken: "abc123def456ghi789"
         *
         * confirmURL: "https://example.com/auth/email/change/verify?token=abc123def456ghi789"
         */
        confirmURL: string
        /**
         * The token generated for canceling the email change request. It can be used by
         * `cancelEmailChange` API to cancel the email change request.
         * @example
         * cancelToken: "xyz789"
         *
         * cancelEmailChange({ token: "xyz789" })
         */
        cancelToken: string
        /**
         * The URL that the user should visit to cancel the email change request.
         * @example
         * cancelToken: "xyz789"
         *
         * cancelURL: "https://example.com/auth/email/change/cancel?token=xyz789"
         */
        cancelURL: string
    }) => Awaitable<void>
}

export interface MagicLinksConfig {
    /**
     * Defines the expiration time for the magic link token in seconds. By default, it is
     * set to 30 minutes (1800 seconds).
     * @example
     * expiresIn: 3600 // 1 hour
     */
    expiresIn?: number
    /**
     * Allow users to sign-up using magic links if they don't have an account yet. If set to `false`,
     * only existing users can sign in using magic links. By default, it is set to `false`.
     * @example
     * allowSignUp: true
     */
    allowSignUp?: boolean
    /**
     * Callback function to send the magic link email. It receives the email address, token, and magic link URL.
     * You must implement this function to send the email using your preferred email service.
     * @example
     * sendMagicLinkEmail: async ({ email, token, url }) => {
     *   // Implement your email sending logic here
     *   await sendEmail({
     *     to: email,
     *     subject: "Your Magic Link",
     *     html: `<p>Click <a href="${url}">here</a> to sign in.</p>`,
     *   })
     * }
     */
    sendMagicLinkEmail?: (options: {
        /**
         * Email address of the user requesting the magic link.
         */
        email: string
        /**
         * The token generated for the magic link. It can be used by `verifyMagicLink` API to authenticate the user.
         * @example
         * token: "abc123def456ghi789"
         */
        token: string
        /**
         * The URL that the user should visit to sign in using the magic link.
         * @example
         * url: "https://example.com/auth/signIn/magicLink/verify?token=abc123def456ghi789"
         */
        url: string
    }) => Awaitable<void>
}

// #region Rate Limiter

export type RateLimiterConfig = Partial<
    RaterLimiterBaseConfig<
        Record<
            // @todo add session origin validation
            //| "session"
            | "signIn"
            | "signInCredentials"
            | "updateSession"
            | "signUp"
            | "getProviderTokens"
            | "refreshUserInfo"
            | "revokeToken"
            | "isProviderConnected"
            | "signOut"
            | "sendVerificationEmail"
            | "verifyEmail"
            | "forgotPassword"
            | "resetPassword"
            | "changePassword"
            | "changeEmail"
            | "verifyEmailChange"
            | "cancelEmailChange"
            | "sendMagicLink"
            | "verifyMagicLink"
            | "oauthCallback",
            RateLimiterRule
        >
    >["rules"]
>

/**
 * Defines the source of trusted proxy headers to construct the incoming request's origin.
 * It can be a URL string or an object with protocol and host properties.
 *
 * @example
 * { url: "x-custom-header" }
 * // or
 * { protocol: "x-forwarded-proto", host: "x-forwarded-host" }
 */
export type TrustedProxyHeadersSource =
    | { url: LiteralUnion<"forwarded"> }
    | {
          protocol: LiteralUnion<"forwarded.proto" | "x-forwarded-proto">
          host: LiteralUnion<"host" | "forwarded.host" | "x-forwarded-host">
      }
