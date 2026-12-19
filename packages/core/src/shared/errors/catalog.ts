export type AuraErrorType =
    /**
     * Authentication lifecycle / session validation failures
     */
    | "AUTH_FLOW"
    /**
     * Identity provider / OAuth specification failures
     */
    | "PROTOCOL"
    /**
     * Gateway timeouts / Fetch errors / Server outages
     */
    | "NETWORK"
    /**
     * Bad user configurations / payload structural checking
     */
    | "VALIDATION"
    | "INTERNAL"

interface CatalogEntry {
    type: AuraErrorType
    statusCode: number
    message: string
    userMessage: string
    name: string
}

export const ERROR_CATALOG = {
    // #region JWT and JOSE
    JWT_EXPIRED: {
        type: "AUTH_FLOW",
        statusCode: 401,
        name: "JwtError",
        message: "The provided JSON Web Token has expired based on its 'exp' claim or maxExpiration (mexp) library settings.",
        userMessage: "Your session has expired based on its max expiration. Please sign in again.",
    },
    JWT_INVALID_SIGNATURE: {
        type: "AUTH_FLOW",
        statusCode: 401,
        name: "JwtError",
        message:
            "The cryptographic signature verification failed. The token token may have been tampered with or signed with an invalid key.",
        userMessage: "Authentication failed. Please sign in again.",
    },
    JWT_MALFORMED: {
        type: "VALIDATION",
        statusCode: 401,
        name: "JwtError",
        message: "The token string does not conform to the standard JWS/JWT three-part structure (header.payload.signature).",
        userMessage: "Authentication failed. Please sign in again.",
    },
    JWT_ALGORITHM_MISMATCH: {
        type: "VALIDATION",
        statusCode: 401,
        name: "JwtError",
        message:
            "The token header specifies an 'alg' that is not permitted by your local library security configuration restrictions.",
        userMessage: "Authentication failed. Please sign in again.",
    },
    JWT_KEY_ROTATION_FAILED: {
        type: "INTERNAL",
        statusCode: 500,
        name: "JwtError",
        message: "Failed to fetch or parse the remote JSON Web Key Set (JWKS) during an automatic signature key rotation cycle.",
        userMessage: "An internal error occurred. Please try again.",
    },
    JWT_SEAL_FAILED: {
        type: "INTERNAL",
        statusCode: 500,
        name: "JwtError",
        message:
            "The HKDF key derivation or AES-GCM encryption pipeline failed while trying to encrypt/seal the session payload.",
        userMessage: "An internal error occurred. Please try again.",
    },
    JWT_UNSEAL_FAILED: {
        type: "INTERNAL",
        statusCode: 500,
        name: "JwtError",
        message:
            "The decryption pattern or integrity authentication tag validation failed during the token unseal execution loop.",
        userMessage: "Authentication failed. Please sign in again.",
    },
    JWT_INVALID_MODE: {
        type: "VALIDATION",
        statusCode: 500,
        name: "JwtError",
        message:
            "The specified session mode does not match structural constraints. Expected configurations: 'sealed', 'signed', or 'encrypted'.",
        userMessage: "Invalid JWT mode configured. Valid options are: 'sealed', 'signed', 'encrypted'.",
    },
    // #region CSRF Token
    CSRF_TOKEN_MISSING: {
        type: "AUTH_FLOW",
        statusCode: 403,
        name: "CsrfError",
        message:
            "State tracking failed because the required CSRF token cookie could not be extracted from incoming request headers.",
        userMessage: "The CSRF token is missing. Please refresh and try again.",
    },
    CSRF_TOKEN_MISMATCH: {
        type: "AUTH_FLOW",
        statusCode: 403,
        name: "CsrfError",
        message:
            "Security violation: The request payload/header anti-forgery token string does not match the value stored in the secure session cookie.",
        userMessage: "CSRF token verification failed. Please refresh and try again.",
    },
    CSRF_DOUBLE_SUBMIT_FAILED: {
        type: "AUTH_FLOW",
        statusCode: 403,
        name: "CsrfError",
        message:
            "The state verification engine failed because the custom 'X-CSRF-Token' header was missing from the mutation request parameters.",
        userMessage: "The CSRF header is missing. Please refresh and try again.",
    },
    CSRF_TOKEN_INVALID: {
        type: "AUTH_FLOW",
        statusCode: 403,
        name: "CsrfError",
        message: "CSRF JWS verification failed because the token signature or structure is malformed or invalid.",
        userMessage: "Invalid CSRF token. Please refresh and try again.",
    },
    CSRF_TOKEN_INVALID_VALUE: {
        type: "AUTH_FLOW",
        statusCode: 403,
        name: "CsrfError",
        message: "CSRF JWS payload is structurally valid, but its internal anti-forgery token claim is missing or malformed.",
        userMessage: "Invalid CSRF token payload. Please refresh and try again.",
    },
    CSRF_TOKEN_EXPIRED: {
        type: "AUTH_FLOW",
        statusCode: 403,
        name: "CsrfError",
        message: "CSRF token verification failed because the JWS expiration timestamp ('exp') has passed.",
        userMessage: "Your CSRF token has expired. Please refresh and try again.",
    },
    // #region Session
    SESSION_NOT_FOUND: {
        type: "AUTH_FLOW",
        statusCode: 401,
        name: "SessionError",
        message:
            "The context evaluation phase failed because the target identifier sessionToken could not be pulled from the cookies object context.",
        userMessage: "The session token is not found. There is no active session.",
    },
    SESSION_EXPIRED: {
        type: "AUTH_FLOW",
        statusCode: 401,
        name: "SessionError",
        message:
            "The user session lifecycle timestamp has exceeded the absolute maximum duration threshold specified in storage settings.",
        userMessage: "Your session has expired. Please sign in again.",
    },
    SESSION_REVOKED: {
        type: "AUTH_FLOW",
        statusCode: 403,
        name: "SessionError",
        message:
            "The session block execution was aborted because the target token was explicitly blacklisted or flagged as inactive in persistence layer checks.",
        userMessage: "Your session has been revoked. Please sign in again.",
    },
    SESSION_MISSING: {
        type: "AUTH_FLOW",
        statusCode: 401,
        name: "SessionError",
        message: "The request does not contain an active session token in the session cookie.",
        userMessage: "The session is missing. Please sign in again.",
    },
    SESSION_INACTIVE: {
        type: "AUTH_FLOW",
        statusCode: 401,
        name: "SessionError",
        message: "The session record exists, but its status is no longer active.",
        userMessage: "Your session is inactive. Please sign in again.",
    },
    SESSION_INVALID: {
        type: "AUTH_FLOW",
        statusCode: 401,
        name: "SessionError",
        message:
            "The framework extracted a session token string, but it failed basic integrity decoding checks or cryptographic signatures.",
        userMessage: "The session is not valid. Its signature or decryption parameters failed.",
    },
    SESSION_SCHEMA_PARSER_FAILED: {
        type: "AUTH_FLOW",
        statusCode: 500,
        name: "SessionError",
        message:
            "Session data validation failed during getSession because the stored or decoded payload did not match the expected session schema.",
        userMessage: "We could not validate your session data. Please sign in again.",
    },
    SESSION_STRATEGY_MISMATCH: {
        type: "VALIDATION",
        statusCode: 500,
        name: "SessionError",
        message:
            "The storage strategy context configuration doesn't align with active adapter engines (e.g. database adapter passed but strategy forced to pure 'jwt').",
        userMessage: "The session handling configuration strategy is mismatched.",
    },
    SESSION_STORE_UNAVAILABLE: {
        type: "INTERNAL",
        statusCode: 503,
        name: "SessionError",
        message:
            "The backing session persistence manager or distributed key-value store cache failed to respond within operational timeout limits.",
        userMessage: "Service temporarily unavailable. Please try again.",
    },
    UPDATE_SESSION_INVALID: {
        type: "AUTH_FLOW",
        statusCode: 400,
        name: "SessionError",
        message:
            "The internal call to 'refreshSession' completed, but returned a nullish value, meaning token mutation could not finish cleanly.",
        userMessage: "Failed to update session parameters.",
    },
    INVALID_SESSION_EXPIRES_VALUE: {
        type: "VALIDATION",
        statusCode: 400,
        name: "SessionError",
        message: "The provided 'session.expires' value is not a valid date string or represents a date that has already passed.",
        userMessage: "The provided session expiration value is invalid. Please supply a valid future date.",
    },
    INVALID_SESSION_STRATEGY: {
        type: "VALIDATION",
        statusCode: 500,
        name: "SessionError",
        message: "The provided 'session.strategy' option string value is unsupported by the engine runtime core configurations.",
        userMessage: "Unknown session strategy configured. Valid options are: 'jwt'.",
    },
    // #region Cookie
    COOKIE_NOT_FOUND: {
        type: "AUTH_FLOW",
        statusCode: 401,
        name: "CookieError",
        message:
            "The request pipeline expected parsing access to a 'Cookie' header block, but the raw header property evaluates to undefined.",
        userMessage: "No cookies found. There is no active session.",
    },
    COOKIE_INVALID_VALUE: {
        type: "AUTH_FLOW",
        statusCode: 401,
        name: "CookieError",
        message:
            "A target cookie identifier was discovered by the parser, but its internal string value payload resolved to blank or nullish data.",
        userMessage: "Expected configuration cookie not found or contains an empty value.",
    },
    SET_COOKIE_NOT_FOUND: {
        type: "INTERNAL",
        statusCode: 500,
        name: "CookieError",
        message:
            "The outbound Response middleware pipeline completed execution, but no structural 'Set-Cookie' header operations were registered.",
        userMessage: "No cookies found in the application response.",
    },
    SET_COOKIE_INVALID_VALUE: {
        type: "INTERNAL",
        statusCode: 500,
        name: "CookieError",
        message:
            "The system attempted to assign outbound state, but the generated value parameter evaluation payload returned a nullish value.",
        userMessage: "The response cookie update target string has a nullish value.",
    },
    /**
     * Auth Errors
     */
    AUTH_CREDENTIALS_INVALID: {
        type: "AUTH_FLOW",
        statusCode: 401,
        name: "AuthError",
        message:
            "The custom user 'authorize' handler function returned a nullish profile structure object or explicitly threw a mismatch validation signal.",
        userMessage: "The user's session couldn't be established with the provided credentials.",
    },
    AUTHORIZE_FAILED: {
        type: "AUTH_FLOW",
        statusCode: 500,
        name: "AuthorizeError",
        message: "An unexpected error occurred while executing the authorize callback during username/password sign-in.",
        userMessage: "We could not complete your sign-in right now. Please try again later.",
    },
    AUTH_PROVIDER_REJECTED: {
        type: "PROTOCOL",
        statusCode: 502,
        name: "AuthError",
        message:
            "The downstream identity provider rejected verification protocols or explicit request parameters during handshake loops.",
        userMessage: "Authentication provider error. Please try again.",
    },
    AUTH_CALLBACK_STATE_INVALID: {
        type: "PROTOCOL",
        statusCode: 400,
        name: "AuthError",
        message:
            "The incoming state value from the third-party endpoint query string failed basic framework schema or parsing validations.",
        userMessage: "Invalid authentication state. Please try again.",
    },
    AUTH_MFA_REQUIRED: {
        type: "AUTH_FLOW",
        statusCode: 403,
        name: "AuthError",
        message:
            "Primary credential step passed, but system identity rules dictate intercepting execution to wait for a Multi-Factor token challenge verification.",
        userMessage: "Multi-factor authentication check is required to continue.",
    },
    AUTH_MFA_CODE_INVALID: {
        type: "AUTH_FLOW",
        statusCode: 401,
        name: "AuthError",
        message:
            "The custom Multi-Factor authentication TOTP/HOTP or SMS code submission string failed validation verification checks against host rules.",
        userMessage: "The multi-factor verification code is invalid.",
    },
    USER_CREATION_FAILED: {
        type: "INTERNAL",
        statusCode: 500,
        name: "AuthError",
        message:
            "The custom lifecycle hook 'onCreateUser' aborted execution, thrown exception handling traps, or returned an unexpected null reference mapping.",
        userMessage: "Failed to create user account with the provided metadata payload.",
    },
    AUTH_BASIC_CREDENTIALS_INVALID: {
        type: "AUTH_FLOW",
        statusCode: 401,
        name: "AuthError",
        message:
            "The HTTP Basic Authentication header failed credential verification. The decoded username and password pair did not match any user records or the authentication provider rejected the credentials.",
        userMessage: "The username or password is incorrect. Please verify your credentials and try again.",
    },
    /**
     * Configuration Errors
     */
    CONFIG_INVALID: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "The primary configuration object argument failed initial structural layout runtime checks during engine context setups.",
        userMessage: "An internal library validation error occurred.",
    },
    CONFIG_MISSING_REQUIRED: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "Crucial framework setup options are absent. Verify that required structural fields are present during initialization mappings.",
        userMessage: "Required core environment parameters are missing from registration settings.",
    },
    CONFIG_BASE_URL_MISSING: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message: "The application base URL could not be resolved from the current runtime configuration.",
        userMessage: "The application base URL is missing. Set BASE_URL or provide valid host/proxy headers.",
    },
    INVALID_AUTH_CONFIGURATION: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "The system cannot establish request resolution routes. Provide a valid 'BASE_URL' system environment configuration value or setup trusted proxy headers.",
        userMessage: "The application context URL cannot be constructed. Set BASE_URL or provide proxy host headers.",
    },
    INVALID_TRUSTED_ORIGIN: {
        type: "VALIDATION",
        statusCode: 400,
        name: "ConfigError",
        message:
            "The request location context was blocked. The incoming value does not match patterns mapped inside your array configuration rules.",
        userMessage: "The incoming ORIGIN is not trusted. Verify your trustedOrigins configuration.",
    },
    INVALID_TRUSTED_ORIGIN_VALUE: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message: "The 'trustedOrigins' configuration value must contain only valid URL strings.",
        userMessage: "Internal library configuration error. Each trustedOrigins value must be a valid URL.",
    },
    CLIENT_BASE_URL_MISSING: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "The client wrapper utility was instantiated inside a non-browser environment (Server Action, API route, etc.) without providing an explicit 'baseURL' fallback string property.",
        userMessage: "baseURL is required when createAuthClient is invoked outside browser environments.",
    },
    POTENTIAL_OPEN_REDIRECT_ATTACK_DETECTED: {
        type: "VALIDATION",
        statusCode: 400,
        name: "ConfigError",
        message:
            "The downstream navigation parameter target path evaluation failed security context tracking verification. The destination URL domain is untrusted.",
        userMessage: "Invalid redirect path intercepted. Potential open redirect attack detected.",
    },
    JOSE_INITIALIZATION_SALT_MISSING: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "Core security initialization failed because both 'AURA_AUTH_SALT' and 'AUTH_SALT' environment string keys are completely missing from runtime access contexts.",
        userMessage: "AURA_AUTH_SALT or AUTH_SALT environment variable is not set. Salt required for key derivation.",
    },
    JOSE_INITIALIZATION_SECRET_MISSING: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "Core security initialization failed because both 'AURA_AUTH_SECRET' and 'AUTH_SECRET' environment string keys are completely missing from runtime access contexts.",
        userMessage: "AURA_AUTH_SECRET environment variable is not set and no fallback secret was provided.",
    },
    INVALID_SALT_SECRET_VALUE: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "The extracted salt string parameter does not fit minimum byte length requirements or baseline entropy targets needed for safe PBKDF2 key derivations.",
        userMessage: "The encryption salt value must be at least 32 bytes long and meet baseline entropy values.",
    },
    INVALID_PEM_KEY_PAIR_MODE_MISMATCH: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "A configuration layout rule conflict was detected. Multiple asymmetric keys were passed but the runtime 'session.mode' parameter was not forced to 'sealed'.",
        userMessage: "Multiple PEM Key Pairs found in runtime configurations require 'sealed' JWT mode.",
    },
    INVALID_PEM_KEY_PAIR_SINGLE_MISMATCH: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "A configuration layout rule conflict was detected. A single asymmetric key pair structure was loaded but the session processing mode was set to 'sealed'.",
        userMessage: "Single PEM key pairs from configurations require 'signed' or 'encrypted' JWT mode.",
    },
    UNSUPPORTED_OAUTH_CONFIGURATION: {
        type: "VALIDATION",
        statusCode: 400,
        name: "OAuthError",
        message:
            "An execution request flow was initialized targeting a specific identity provider code string that doesn't exist within initialized provider definitions.",
        userMessage: "The targeted OAuth provider has not been configured in the initialization parameters.",
    },
    INVALID_ACCESS_TOKEN_OAUTH_CONFIG: {
        type: "VALIDATION",
        statusCode: 500,
        name: "OAuthError",
        message:
            "The runtime provider definition block lacks token endpoints, formatting methods, or client routing configurations required for handshake mutations.",
        userMessage: "The remote access token exchange profile setup parameters are invalid.",
    },
    INVALID_OAUTH_ACCESS_TOKEN_RESPONSE: {
        type: "PROTOCOL",
        statusCode: 502,
        name: "OAuthError",
        message:
            "The outbound HTTP request to the remote identity provider token exchange endpoint failed validation checks. The response 'ok' field resolved to false.",
        userMessage: "The authorization server rejected the request during the token exchange handshake.",
    },
    INVALID_OAUTH_ACCESS_TOKEN_RES_FORMAT: {
        type: "PROTOCOL",
        statusCode: 502,
        name: "OAuthError",
        message:
            "The third-party authentication server responded with an HTTP status 200, but the returned data block structure fails schema verification (e.g. missing 'access_token').",
        userMessage: "The identity provider token payload did not satisfy standard schema formats.",
    },
    INVALID_ACCESS_TOKEN: {
        type: "PROTOCOL",
        statusCode: 401,
        name: "OAuthError",
        message:
            "The external authorization endpoint directly responded with an explicit error code payload parameter during token processing loops.",
        userMessage: "Failed to clear identity transport verification down to the provider.",
    },
    UNKNOWN_OAUTH_ACCESS_TOKEN_ERROR: {
        type: "PROTOCOL",
        statusCode: 502,
        name: "OAuthError",
        message:
            "An unexpected runtime code path crash or unclassified transport exception occurred during the remote provider access token exchange execution flow.",
        userMessage: "An unclassified token pipeline failure occurred during third-party processing.",
    },
    INVALID_USER_INFO: {
        type: "PROTOCOL",
        statusCode: 502,
        name: "OAuthError",
        message:
            "The downstream mapping verification phase was aborted because the decoded third-party profile structure does not expose a stable immutable mapping key (id/sub/uid).",
        userMessage: "The provider profile identity map did not supply an immutable index key (id/sub/uid).",
    },
    INVALID_OAUTH_USER_INFO_RESPONSE: {
        type: "PROTOCOL",
        statusCode: 502,
        name: "OAuthError",
        message:
            "The downstream endpoint fetch request to the provider user profile storage API returned an invalid response code status.",
        userMessage: "The resource userInfo target server returned an error code response.",
    },
    INVALID_OAUTH_USER_INFO_RES_FORMAT: {
        type: "PROTOCOL",
        statusCode: 502,
        name: "OAuthError",
        message:
            "The provider profile user data response format did not match semantic JSON object types required for downstream database generation.",
        userMessage: "The returned user info profile structure payload is corrupted or unexpected.",
    },
    UNKNOWN_OAUTH_USER_INFO_ERROR: {
        type: "PROTOCOL",
        statusCode: 502,
        name: "OAuthError",
        message:
            "An unmapped connection trap exploded during asynchronous background operations inside the default profile fetch pipeline routines.",
        userMessage: "Failed to communicate clean state down to the user configuration data provider.",
    },
    INVALID_CUSTOM_USER_INFO_ERROR: {
        type: "VALIDATION",
        statusCode: 500,
        name: "OAuthError",
        message:
            "The host application developer supplied a custom 'profile' mapping block callback method, but the return value runtime resolution returned undefined or threw an error.",
        userMessage: "The custom userinfo mapper callback returned an empty payload reference or threw.",
    },
    UNKNOWN_CUSTOM_USER_INFO_ERROR: {
        type: "PROTOCOL",
        statusCode: 502,
        name: "OAuthError",
        message:
            "An unclassified system runtime breakdown occurred while trying to process data records down inside the developer's user profile normalization routine.",
        userMessage: "An internal engine exception stopped custom resource user tracking map executions.",
    },
    AUTH_CALLBACK_MISSING_PARAMETERS: {
        type: "PROTOCOL",
        statusCode: 400,
        name: "OAuthError",
        message:
            "The incoming callback route handler intercepted a processing execution path where query location search fields are missing vital OAuth spec values ('code' or 'state').",
        userMessage: "Expected security parameter state or exchange code is completely missing from request.",
    },
    AUTH_MISMATCHING_STATE: {
        type: "PROTOCOL",
        statusCode: 400,
        name: "OAuthError",
        message:
            "CSRF state attack prevented. The 'state' payload value extracted from incoming third-party route query properties doesn't match local session storage values.",
        userMessage: "The provided state passed in the OAuth response does not match the stored token state.",
    },
    INVALID_OAUTH_PROVIDER_URL_CONFIG: {
        type: "VALIDATION",
        statusCode: 500,
        name: "OAuthError",
        message:
            "A required structural provider URL definition configuration parameter is empty or holds an invalid URI layout inside your provider customization registry.",
        userMessage: "The authorization gateway URL setup rule is missing from the custom provider setup object.",
    },
    INVALID_OAUTH_PROVIDER_SCHEMA_CONFIG: {
        type: "VALIDATION",
        statusCode: 500,
        name: "OAuthError",
        message:
            "The loaded configuration settings array failed standard library schema validation checks against required engine operational footprints.",
        userMessage: "The provider context configuration properties failed standard schema verification checks.",
    },
    DUPLICATED_OAUTH_PROVIDER_ID: {
        type: "VALIDATION",
        statusCode: 500,
        name: "OAuthError",
        message:
            "The registration collection contains duplicate identifier keys. Unique registration indices are mandatory across tracking providers.",
        userMessage: "Duplicate identification keys detected in the engine providers registration list.",
    },
    INVALID_ENVIRONMENT_CONFIGURATION: {
        type: "VALIDATION",
        statusCode: 500,
        name: "OAuthError",
        message:
            "The framework cannot resolve environment credentials for the current provider target. Make sure target system secret variables are configured properly.",
        userMessage: "Client identification strings or secret hashes are missing from configuration contexts.",
    },
    PKCE_VERIFIER_INVALID: {
        type: "PROTOCOL",
        statusCode: 400,
        name: "OAuthError",
        message:
            "The generated or passed PKCE 'code_verifier' configuration string structure does not fulfill security specification layout rules (must be between 43 and 128 characters long).",
        userMessage: "The cryptographic dynamic code verifier does not fit structural specification constraints (43-128 chars).",
    },
    AUTH_INVALID_PROXY_HEADERS_CONFIG: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "Security assertion failed during instantiation: 'trustedProxyHeaders' was enabled, but 'trustedOrigins' is completely empty or undefined. Real proxy networks require explicit origin mapping rules to mitigate host-header hijacking and cache-poisoning vectors.",
        userMessage:
            "Internal configuration failure. Enabling trusted proxy headers requires an explicit trusted origins array setup.",
    },
    OAUTH_INVALID_CONTENT_TYPE: {
        type: "PROTOCOL",
        statusCode: 502,
        name: "OAuthError",
        message:
            "The remote identity provider endpoint returned an invalid Content-Type header. Expected 'application/json', but received an incompatible format (e.g., text/html). This usually indicates an upstream server error, proxy block, or provider outage.",
        userMessage:
            "The identity provider returned an unreadable response format. Please try again or check the provider status.",
    },
    /**
     * Schema Errors
     */
    SCHEMA_INVALID_MODE: {
        type: "VALIDATION",
        statusCode: 500,
        name: "SchemaError",
        message:
            "The identity mapping configuration validation mode string is unsupported. Supported string flags: 'strip', 'passthrough', 'strict', 'partial'.",
        userMessage: "Unsupported schema parsing parameters configuration. Options: 'strip', 'passthrough', 'strict', 'partial'.",
    },
    SCHEMA_UNSUPPORTED: {
        type: "VALIDATION",
        statusCode: 500,
        name: "SchemaError",
        message:
            "The library failed to find a matching validator compiler module. The custom strategy must inherit from supported engines: Zod, Valibot, Typebox, or Arktype.",
        userMessage: "Unsupported structural compilation type. Supported adapters: Zod, Valibot, Typebox, Arktype.",
    },
    SCHEMA_PARSER_FAILED: {
        type: "VALIDATION",
        statusCode: 500,
        name: "SchemaError",
        message:
            "The schema validator failed to parse or execute the configured schema. This typically indicates a malformed schema definition or a runtime parser issue inside the selected validation adapter.",
        userMessage:
            "An internal schema parsing error occurred. Please verify your schema configuration and validation adapter setup.",
    },
    /**
     * Network Errors
     */
    NETWORK_REQUEST_FAILED: {
        type: "NETWORK",
        statusCode: 502,
        name: "NetworkError",
        message:
            "The internal network wrapper failed to establish a secure HTTP connection handshake with upstream servers or external REST resource targets.",
        userMessage: "An internal outgoing transport network execution failed down to external services.",
    },
    NETWORK_TIMEOUT: {
        type: "NETWORK",
        statusCode: 504,
        name: "NetworkError",
        message:
            "The external API target connection pool or request fetch signal context exceeded designated millisecond timeout threshold rules without returning headers.",
        userMessage: "The network response time tracking expired before receiving data headers.",
    },
    /**
     * OpenID Connect Errors
     */
    OIDC_DISCOVERY_INVALID_RESPONSE: {
        type: "PROTOCOL",
        statusCode: 502,
        name: "OidcDiscoveryError",
        message:
            "The outbound HTTP request to the OpenID Connect metadata endpoint configuration route returned a non-2xx status code. The response 'ok' field resolved to false.",
        userMessage: "The OpenID Connect discovery endpoint rejected the configuration request or is currently unreachable.",
    },
    OIDC_DISCOVERY_NETWORK_FAILED: {
        type: "NETWORK",
        statusCode: 504,
        name: "OidcDiscoveryError",
        message:
            "An unhandled transport exception, socket hang-up, or DNS resolution failure occurred while communicating with the remote OIDC identity service provider context.",
        userMessage:
            "A network pipeline failure occurred while discovering configuration metadata properties from the third-party provider.",
    },
    OIDC_DISCOVERY_INVALID_FORMAT_RESPONSE: {
        type: "PROTOCOL",
        statusCode: 502,
        name: "OidcDiscoveryError",
        message:
            "The OIDC discovery endpoint returned a payload structure that could not be parsed as a valid JSON object. The stream processing operation failed.",
        userMessage: "The OIDC discovery document format is malformed or corrupted.",
    },
    OIDC_DISCOVERY_ISSUER_MISMATCH: {
        type: "PROTOCOL",
        statusCode: 502,
        name: "OidcDiscoveryError",
        message:
            "OIDC metadata validation failed. The 'issuer' URL string returned in the remote discovery document does not exactly match the original provider base configuration URL. Verification stopped to prevent open validation or provider redirection vulnerabilities.",
        userMessage: "The identity provider configuration could not be securely verified due to a provider issuer mismatch.",
    },
    OIDC_DISCOVERY_INVALID_SCHEMA: {
        type: "VALIDATION",
        statusCode: 502,
        name: "OidcDiscoveryError",
        message:
            "The OIDC discovery document failed structural validation against the OpenID Provider Metadata schema. Required fields may be missing or malformed.",
        userMessage: "The identity provider discovery document is invalid or incomplete.",
    },
    OIDC_NONCE_MISMATCH: {
        type: "PROTOCOL",
        statusCode: 400,
        name: "OidcIdTokenError",
        message:
            "The nonce claim in the ID Token does not match the nonce value stored during the authorization request. This may indicate a replay attack or session mismatch.",
        userMessage: "Authentication failed due to a security validation error. Please sign in again.",
    },
    OIDC_ID_TOKEN_INVALID: {
        type: "PROTOCOL",
        statusCode: 401,
        name: "OidcIdTokenError",
        message:
            "The ID Token failed validation. The token may be malformed, expired, or contain invalid claims after signature verification.",
        userMessage: "Authentication failed. Please sign in again.",
    },
    OIDC_USERINFO_INVALID_SCHEMA: {
        type: "VALIDATION",
        statusCode: 502,
        name: "OidcUserInfoError",
        message: "The UserInfo endpoint response failed structural validation against the OpenID Connect standard claims schema.",
        userMessage: "The identity provider returned invalid user information.",
    },
    OIDC_JWKS_INVALID_RESPONSE: {
        type: "PROTOCOL",
        statusCode: 502,
        name: "OidcJwksError",
        message: "The outbound HTTP request to the JWKS endpoint returned a non-2xx status code or could not be retrieved.",
        userMessage: "The identity provider key set could not be retrieved.",
    },
    OIDC_JWKS_INVALID_SCHEMA: {
        type: "VALIDATION",
        statusCode: 502,
        name: "OidcJwksError",
        message:
            "The JWKS document failed structural validation against the JSON Web Key Set schema. Required keys array may be missing or malformed.",
        userMessage: "The identity provider key set format is invalid.",
    },
    OIDC_INVALID_ISSUER_PARAMS: {
        type: "VALIDATION",
        statusCode: 502,
        name: "OIDCInvalidIssuerError",
        message: "The configured OpenID Connect issuer parameters are missing or invalid, preventing issuer validation.",
        userMessage: "The identity provider configuration is invalid. Please check issuer settings and try again.",
    },
    OAUTH_INVALID_REFRESH_TOKEN_CONFIG: {
        type: "VALIDATION",
        statusCode: 500,
        name: "OAuthError",
        message:
            "The token refresh sequence was aborted because the targeted OAuth provider instance does not have a refresh token strategy configured. Ensure that your provider registration includes token rotation settings or appropriate scopes (e.g., 'offline_access').",
        userMessage:
            "Internal library configuration error. Token refresh operations are not enabled or configured for this identity provider.",
    },
    OAUTH_INVALID_REFRESH_TOKEN_RESPONSE: {
        type: "PROTOCOL",
        statusCode: 401,
        name: "OAuthError",
        message:
            "The remote identity provider rejected the refresh token exchange request. The response 'ok' field resolved to false. This typically indicates that the refresh token has expired, been reused, or has been explicitly revoked by the end-user.",
        userMessage: "Your secure session renewal failed. Please sign in again to continue.",
    },
    INVALID_ACCESS_TOKEN_RETRIEVING_REFRESH_USER_INFO: {
        type: "VALIDATION",
        statusCode: 401,
        name: "AuthError",
        message:
            "The profile refresh sequence was aborted because a valid access token could not be extracted or resolved from the current session context inside the refreshUserInfo function.",
        userMessage: "Failed to sync profile data. Your active session access token is missing or invalid.",
    },
    INVALID_REFRESH_USER_INFO_RESPONSE: {
        type: "PROTOCOL",
        statusCode: 502,
        name: "AuthError",
        message:
            "The outbound HTTP request to the provider user info profile endpoint returned a non-2xx status code during a profile synchronization request. The response 'ok' field resolved to false.",
        userMessage: "The identity provider rejected the request to update profile details.",
    },
    INVALID_REFRESH_USER_INFO_NETWORK: {
        type: "NETWORK",
        statusCode: 504,
        name: "AuthError",
        message:
            "A raw connection timeout, network failure, or socket hang-up occurred while trying to retrieve updated user info metadata from the remote identity platform.",
        userMessage: "A network transport failure prevented fetching updated profile data from the provider.",
    },
    OAUTH_INVALID_REVOKE_TOKEN_CONFIG: {
        type: "VALIDATION",
        statusCode: 500,
        name: "OAuthError",
        message:
            "The token revocation sequence was aborted because the targeted OAuth provider instance does not have a revocation endpoint or strategy configured.",
        userMessage:
            "Internal library configuration error. Token revocation operations are not enabled or configured for this identity provider.",
    },
    OAUTH_INVALID_REVOKE_TOKEN_RESPONSE: {
        type: "PROTOCOL",
        statusCode: 400,
        name: "OAuthError",
        message:
            "The remote identity provider rejected the revocation token request. The response 'ok' field resolved to false. This typically indicates that the access token is invalid, or has already been explicitly revoked by the end-user.",
        userMessage: "Failed to communicate token revocation down to the identity provider.",
    },
    OAUTH_INVALID_REVOKE_TOKEN_PROCESS: {
        type: "PROTOCOL",
        statusCode: 502,
        name: "OAuthError",
        message:
            "The token revocation operation failed because the upstream server returned a non-200 status code. Per the RFC 7009 specification, successful token invalidation requests must respond with an HTTP status 200.",
        userMessage: "The identity provider encountered an error while processing the token revocation.",
    },
    DATABASE_TOKEN_HASH_NOT_FOUND: {
        type: "AUTH_FLOW",
        statusCode: 401,
        name: "SessionError",
        message:
            "The session verification query completed successfully, but the database returned a nullish record matching the provided session token hash identifier reference.",
        userMessage: "The session was not found in the database. Please sign in again.",
    },
    OAUTH_UNLINKED_ACCOUNT_ERROR: {
        type: "AUTH_FLOW",
        statusCode: 400,
        name: "OAuthError",
        message:
            "No linked connection exists between the selected OAuth provider and the active user session. The revocation or unlinking operation was aborted.",
        userMessage: "The specified identity provider is not connected to your account.",
    },
    OAUTH_ACCOUNT_USER_MISMATCH: {
        type: "AUTH_FLOW",
        statusCode: 409,
        name: "OAuthError",
        message:
            "Identity linkage assertion failed. The target OAuth account record is bound to a different user identifier than the currently authenticated session user.",
        userMessage: "This identity provider account is already linked to a different user.",
    },
    MISSING_ADAPTER_IN_STATEFUL_STRATEGY: {
        type: "INTERNAL",
        statusCode: 500,
        name: "ConfigError",
        message:
            "Initialization aborted: The 'database' session strategy was selected, but no database adapter was provided in the configuration settings. Stateful session management requires an adapter instance to execute database operations.",
        userMessage:
            "Internal library configuration error. Database session strategy requires an adapter instance to be configured.",
    },
    EMAIL_ALREADY_REGISTERED: {
        type: "AUTH_FLOW",
        statusCode: 409,
        name: "AuthError",
        message:
            "The registration request was rejected because the provided email address is already associated with an existing user record in the system.",
        userMessage: "This email address is already registered. Please sign in or use a different email.",
    },
    INVALID_SLIDING_THRESHOLD_CONFIG_VALUE: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "Initialization aborted: The 'slidingThreshold' configuration value must be a floating-point number between 0 and 1 (inclusive), representing a percentage fraction of the total session lifespan.",
        userMessage: "Internal library configuration error. The sliding session threshold must be a number between 0 and 1.",
    },
    INVALID_CUSTOM_TRUSTED_PROXY_HEADERS_CONFIG: {
        type: "AUTH_FLOW",
        statusCode: 500,
        name: "ConfigError",
        message:
            "Initialization aborted: The custom 'trustedProxyHeaders' configuration is insecure or invalid. Allowing arbitrary or untrusted headers to construct the absolute application URL exposes the server to Host Header Injection and request forgery vulnerabilities.",
        userMessage:
            "Internal library configuration error. The custom trusted proxy headers configuration allows unsafe URL construction.",
    },
    INVALID_BASE_PATH_CONFIG: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "The 'basePath' configuration value must be a valid string that starts with a leading slash ('/'). The provided value does not meet this requirement.",
        userMessage: "Internal library configuration error. The basePath must start with a leading slash ('/').",
    },
    INVALID_BASE_URL_CONFIG: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "The 'baseURL' configuration value must be a valid URL string. The provided value does not meet this requirement.",
        userMessage: "Internal library configuration error. The baseURL must be a valid URL string.",
    },
    INVALID_EMAIL_VERIFICATION_EXPIRES_IN_VALUE: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "The 'expiresIn' configuration value for email verification must be a positive integer representing the number of seconds until expiration. The provided value does not meet this requirement.",
        userMessage: "Internal library configuration error. The email verification expiration time must be a positive integer.",
    },
    USER_NOT_FOUND: {
        type: "AUTH_FLOW",
        statusCode: 404,
        name: "AuthError",
        message:
            "The requested user record could not be found in the database. The provided identifier does not match any existing user.",
        userMessage: "The user account could not be found. Please check your credentials and try again.",
    },
    INVALID_EMAIL_VERIFICATION_TOKEN: {
        type: "AUTH_FLOW",
        statusCode: 400,
        name: "AuthError",
        message:
            "The email verification token provided is invalid, expired, or has already been used. The token does not match any active verification records.",
        userMessage: "The email verification link is invalid or has expired. Please request a new verification email.",
    },
    SEND_VERIFICATION_EMAIL_NOT_IMPLEMENTED: {
        type: "INTERNAL",
        statusCode: 500,
        name: "ConfigError",
        message:
            "The 'sendVerificationEmail' callback function is not implemented in the configuration. This function is required to send email verification links to users.",
        userMessage:
            "Internal library configuration error. The sendVerificationEmail callback must be implemented to send verification emails.",
    },
    /**
     * Used in silent authentication flows where a user is not found, but we don't want to expose that
     * fact to the client for security reasons. Some usages like sendVerificationEmail and forgotPassword
     * will return this error code instead of USER_NOT_FOUND to avoid leaking information about whether a user exists.
     */
    SILENT_USER_NOT_FOUND: {
        type: "AUTH_FLOW",
        statusCode: 200,
        name: "AuthError",
        message:
            "The requested user record could not be found in the database. The provided identifier does not match any existing user.",
        userMessage: "The user account could not be found. Please check your credentials and try again.",
    },
    INVALID_RESET_PASSWORD_TOKEN: {
        type: "VALIDATION",
        statusCode: 422,
        name: "ValidationError",
        message: "The provided password reset token is invalid or has expired.",
        userMessage: "Invalid or expired password reset token.",
    },
    NO_CREDENTIALS_ACCOUNT_FOUND: {
        type: "AUTH_FLOW",
        statusCode: 404,
        name: "AuthError",
        message: "No credential account was found for the user associated with the provided reset token.",
        userMessage: "No credential account found for the user. Please contact support.",
    },
    INVALID_PASSWORD_RESET_EXPIRES_IN_VALUE: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "The 'expiresIn' configuration value for password reset must be a positive integer representing the number of seconds until expiration. The provided value does not meet this requirement.",
        userMessage: "Internal library configuration error. The password reset expiration time must be a positive integer.",
    },
    INVALID_CURRENT_PASSWORD: {
        type: "AUTH_FLOW",
        statusCode: 401,
        name: "AuthError",
        message: "The provided current password does not match the stored password for the user.",
        userMessage: "The current password is incorrect. Please try again.",
    },
    INVALID_PASSWORD_HASH_IN_PASSWORD_CHANGE: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "The password hashing function returned an invalid hash value during the password change operation. The hash must be a non-empty string.",
        userMessage: "Internal library configuration error. The password hashing function returned an invalid hash.",
    },
    UNSUPPORTED_FUNCTION_IN_STATELESS_MODE: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "The custom credentials hash or verify function provided in the configuration is invalid. The two functions must be provided together and must be valid functions.",
        userMessage:
            "Internal library configuration error. The custom credentials hash and verify functions must be provided together and must be valid functions.",
    },
    CHANGE_EMAIL_NOT_IMPLEMENTED: {
        type: "INTERNAL",
        statusCode: 500,
        name: "ConfigError",
        message:
            "The requested function is not supported in stateless mode. Please check your configuration and ensure that you are using a stateful session strategy for this operation.",
        userMessage: "This operation is not supported in stateless mode. Please contact support for assistance.",
    },
    FAILED_TO_REVOKE_SESSIONS_AFTER_PASSWORD_CHANGE: {
        type: "AUTH_FLOW",
        statusCode: 500,
        name: "AuthError",
        message:
            "Failed to revoke all active sessions after a password change. This may indicate a database or session management issue.",
        userMessage: "An error occurred while updating your password. Please try again later.",
    },
    INVALID_CUSTOM_CREDENTIALS_HASH_OR_VERIFY_FUNCTION: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "The custom credentials hash or verify function provided in the configuration is invalid. The two functions must be provided together and must be valid functions.",
        userMessage:
            "Internal library configuration error. The custom credentials hash and verify functions must be provided together and must be valid functions.",
    },
    INVALID_EMAIL_CHANGE_EXPIRES_IN_VALUE: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "The 'expiresIn' configuration value for email change must be a positive integer representing the number of seconds until expiration. The provided value does not meet this requirement.",
        userMessage:
            "Internal library configuration error. The custom credentials hash and verify functions must be provided together and must be valid functions.",
    },
    INVALID_EMAIL_CHANGE_TOKEN: {
        type: "VALIDATION",
        statusCode: 401,
        name: "ValidationError",
        message: "The provided email change token is invalid or has expired.",
        userMessage: "Invalid or expired email change token.",
    },
    INVALID_EMAIL_VALUE: {
        type: "VALIDATION",
        statusCode: 400,
        name: "ValidationError",
        message: "The provided email value is invalid. It must be a non-empty string and a valid email format.",
        userMessage: "The provided email address is invalid. Please enter a valid email address.",
    },
    USER_EMAIL_NOT_FOUND: {
        type: "AUTH_FLOW",
        statusCode: 404,
        name: "AuthError",
        message: "The user does not have an email address associated with their account.",
        userMessage: "User email not found. Please contact support.",
    },
    INVALID_MAGIC_LINK_EXPIRES_IN_VALUE: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "The 'expiresIn' configuration value for magic links must be a positive integer representing the number of seconds until expiration. The provided value does not meet this requirement.",
        userMessage: "Internal library configuration error. The magic link expiresIn must be a positive integer.",
    },
    MAGIC_LINK_SEND_EMAIL_NOT_IMPLEMENTED: {
        type: "VALIDATION",
        statusCode: 500,
        name: "ConfigError",
        message:
            "The 'sendMagicLinkEmail' function is not implemented in the magicLinks configuration. This function is required to send magic link emails.",
        userMessage: "Internal library configuration error. The sendMagicLinkEmail function is not implemented.",
    },
    INVALID_MAGIC_LINK_TOKEN: {
        type: "VALIDATION",
        statusCode: 422,
        name: "ValidationError",
        message: "The provided magic link token is invalid or has expired.",
        userMessage: "Invalid or expired magic link token.",
    },
    SIGNUP_NOT_ALLOWED_FOR_MAGIC_LINK: {
        type: "VALIDATION",
        statusCode: 403,
        name: "ValidationError",
        message: "Sign-up is not allowed for magic link authentication. The user must already exist.",
        userMessage: "Sign-up is not allowed for magic link authentication. Please sign in with an existing account.",
    },
    OAUTH_ACCOUNT_NOT_FOUND: {
        type: "AUTH_FLOW",
        statusCode: 404,
        name: "OAuthError",
        message: "The requested OAuth account could not be found for the current user.",
        userMessage: "The specified identity provider is not connected to your account.",
    },
    AUTH_PROVIDER_MISMATCH: {
        type: "AUTH_FLOW",
        statusCode: 400,
        name: "OAuthError",
        message: "The OAuth provider does not match the stored transaction.",
        userMessage: "The OAuth provider does not match the stored transaction.",
    },
    AUTH_TRANSACTION_EXPIRED: {
        type: "AUTH_FLOW",
        statusCode: 400,
        name: "OAuthError",
        message: "The OAuth transaction has expired. Please try signing in again.",
        userMessage: "The OAuth transaction has expired. Please try signing in again.",
    },
    ACCOUNT_INACTIVE: {
        type: "AUTH_FLOW",
        statusCode: 403,
        name: "AccountError",
        message: "The account is inactive and cannot be used for authentication.",
        userMessage: "This account is inactive. Please contact support.",
    },
    // #region OAuth Provider Tokens
    PROVIDER_TOKENS_NOT_FOUND: {
        type: "AUTH_FLOW",
        statusCode: 401,
        name: "ProviderTokenError",
        message: "Failed to resolve provider tokens from the request context.",
        userMessage: "Provider tokens were not found. There is no active provider connection.",
    },
} satisfies Record<string, CatalogEntry>

export type AuraErrorCode = keyof typeof ERROR_CATALOG
