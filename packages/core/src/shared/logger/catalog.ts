export const LOG_MESSAGES = {
    // #region General & System
    SERVER_ERROR: {
        facility: 10,
        severity: "error",
        message: "Unexpected internal server error during authentication",
    },
    UNTRUSTED_ORIGIN: {
        facility: 10,
        severity: "error",
        message: "The constructed origin URL is not trusted",
    },
    IDENTITY_VALIDATION_DISABLED: {
        facility: 4,
        severity: "warning",
        message: "Identity validation is disabled. User data will not be validated against a schema",
    },
    // #region Sign-Up
    SIGN_UP_INITIATED: {
        facility: 4,
        severity: "debug",
        message: "Starting sign-up operation",
    },
    SIGN_UP_SUCCESS: {
        facility: 4,
        severity: "info",
        message: "User registered and authenticated",
    },
    SIGN_UP_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred during sign-up operation",
    },
    // #region Sign-In Credentials
    SIGN_IN_CREDENTIALS_INITIATED: {
        facility: 4,
        severity: "debug",
        message: "Starting credentials sign-in operation",
    },
    CREDENTIALS_SIGN_IN_SUCCESS: {
        facility: 4,
        severity: "info",
        message: "User authenticated with credentials",
    },
    SIGN_IN_CREDENTIALS_SUCCESS: {
        facility: 4,
        severity: "info",
        message: "Credentials sign-in operation completed",
    },
    SIGN_IN_CREDENTIALS_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred during credentials sign-in operation",
    },
    AUTH_SIGN_IN_FAILED: {
        facility: 4,
        severity: "error",
        message: "Sign-in operation failed",
    },
    // #region Sign-Out
    SIGN_OUT_INITIATED: {
        facility: 4,
        severity: "debug",
        message: "Starting sign-out operation",
    },
    SIGN_OUT_SUCCESS: {
        facility: 4,
        severity: "info",
        message: "Session cleared and sign-out operation completed",
    },
    SIGN_OUT_FAILED: {
        facility: 4,
        severity: "error",
        message: "Sign-out operation failed",
    },
    // #region Session Lifecycle
    SESSION_GET_START: {
        facility: 4,
        severity: "debug",
        message: "Starting session retrieval operation",
    },
    SESSION_CREATE_START: {
        facility: 4,
        severity: "debug",
        message: "Starting session creation operation",
    },
    SESSION_CREATE_SUCCESS: {
        facility: 4,
        severity: "info",
        message: "Session created",
    },
    SESSION_CREATE_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred during session creation operation",
    },
    SESSION_REFRESH_SUCCESS: {
        facility: 4,
        severity: "info",
        message: "Session refreshed",
    },
    UPDATE_SESSION_INITIATED: {
        facility: 4,
        severity: "debug",
        message: "Starting session update operation",
    },
    UPDATE_SESSION_INVALID: {
        facility: 4,
        severity: "error",
        message: "Session update operation failed due to invalid session state",
    },
    SESSION_NOT_FOUND: {
        facility: 4,
        severity: "error",
        message: "Session token was not found in the request cookies",
    },
    AUTH_SESSION_INVALID: {
        facility: 4,
        severity: "notice",
        message: "Session token is missing, expired, or invalid",
    },
    SESSION_DESTROY_SUCCESS: {
        facility: 4,
        severity: "info",
        message: "Session destroyed",
    },
    // #region Revoked & Token Lifecycle
    SESSION_REVOKE_SUCCESS: {
        facility: 4,
        severity: "info",
        message: "Session revoked",
    },
    SESSION_REVOKE_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred during session revocation operation",
    },
    OAUTH_TOKEN_REVOKED: {
        facility: 4,
        severity: "info",
        message: "OAuth token revoked successfully",
    },
    OAUTH_TOKEN_REVOKE_INITIATED: {
        facility: 4,
        severity: "debug",
        message: "Starting OAuth token revocation with the provider",
    },
    REVOKE_TOKEN_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred during OAuth token revocation operation",
    },
    ACCESS_TOKEN_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred while generating or validating access token",
    },
    PROVIDER_TOKENS_GET_SUCCESS: {
        facility: 4,
        severity: "info",
        message: "Provider tokens retrieval operation completed",
    },
    PROVIDER_TOKENS_REFRESH_SUCCESS: {
        facility: 4,
        severity: "info",
        message: "OAuth provider tokens refreshed",
    },
    GET_PROVIDER_TOKENS_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred during provider tokens retrieval operation",
    },
    // #region CSRF & Redirect Security
    CSRF_TOKEN_ISSUED: {
        facility: 4,
        severity: "debug",
        message: "Issued a new CSRF token to the client",
    },
    CSRF_TOKEN_VALIDATION: {
        facility: 4,
        severity: "debug",
        message: "Starting CSRF token validation operation",
    },
    CSRF_TOKEN_VERIFIED: {
        facility: 4,
        severity: "info",
        message: "CSRF token verification succeeded",
    },
    MISMATCHING_STATE: {
        facility: 4,
        severity: "critical",
        message: "OAuth response state parameter does not match the stored state value",
    },
    OPEN_REDIRECT_ATTACK: {
        facility: 4,
        severity: "warning",
        message: "Detected redirect target that does not match the trusted origin",
    },
    POTENTIAL_OPEN_REDIRECT_ATTACK_DETECTED: {
        facility: 4,
        severity: "critical",
        message: "Blocked redirect to untrusted or external URL (potential open redirect attack)",
    },
    // #region Cookies
    COOKIE_HTTPONLY_DISABLED: {
        facility: 10,
        severity: "critical",
        message:
            "Cookie is configured without HttpOnly. This allows JavaScript access via document.cookie and increases XSS exposure.",
    },
    COOKIE_WILDCARD_DOMAIN: {
        facility: 10,
        severity: "critical",
        message: "Cookie 'Domain' is set to a wildcard, which is insecure and should be avoided.",
    },
    COOKIE_SECURE_DISABLED: {
        facility: 10,
        severity: "warning",
        message:
            "Cookie is configured with 'Secure' but the request is not HTTPS. The 'Secure' attribute will be ignored by the browser.",
    },
    COOKIE_SAMESITE_NONE_WITHOUT_SECURE: {
        facility: 10,
        severity: "warning",
        message: "Cookie uses SameSite=None without Secure. Falling back to SameSite=Lax for safer defaults.",
    },
    COOKIE_INSECURE_IN_PRODUCTION: {
        facility: 10,
        severity: "critical",
        message: "Cookies are being served over an insecure connection in production, which is a serious security risk.",
    },
    COOKIE_HOST_STRATEGY_INSECURE: {
        facility: 10,
        severity: "critical",
        message: "__Host- cookies require a secure HTTPS context. Falling back to standard cookie settings.",
    },
    // #region OAuth Flow
    INVALID_OAUTH_CONFIGURATION: {
        facility: 10,
        severity: "error",
        message: "The OAuth provider configuration is invalid or incomplete",
    },
    OAUTH_ACCESS_TOKEN_REQUEST_INITIATED: {
        facility: 10,
        severity: "debug",
        message: "Starting OAuth access token request to the provider",
    },
    SIGN_IN_INITIATED: {
        facility: 4,
        severity: "info",
        message: "Starting OAuth sign-in operation for the selected provider",
    },
    OAUTH_ACCOUNT_MISSING: {
        facility: 10,
        severity: "warning",
        message: "OAuth provider account was not found for the user",
    },
    OAUTH_ACCOUNT_USER_MISMATCH: {
        facility: 4,
        severity: "error",
        message: "OAuth account does not belong to the authenticated user",
    },
    OAUTH_PROVIDER_CONNECTED_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred while connecting OAuth provider to user account",
    },
    OAUTH_UNLINKED_ACCOUNT_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred while unlinking OAuth account from user",
    },
    OAUTH_INVALID_CONTENT_TYPE: {
        facility: 10,
        severity: "error",
        message: "OAuth endpoint returned an invalid Content-Type header",
    },
    INVALID_OAUTH_ACCESS_TOKEN_RESPONSE: {
        facility: 10,
        severity: "error",
        message: "OAuth access token endpoint returned an invalid or malformed response",
    },
    OAUTH_ACCESS_TOKEN_ERROR: {
        facility: 10,
        severity: "error",
        message: "OAuth access token endpoint returned an error response",
    },
    OAUTH_ACCESS_TOKEN_RESOLVED: {
        facility: 10,
        severity: "info",
        message: "Successfully retrieved OAuth access token from the provider",
    },
    OAUTH_USERINFO_REQUEST_INITIATED: {
        facility: 10,
        severity: "debug",
        message: "Starting OAuth userinfo request to the provider",
    },
    OAUTH_USERINFO_INVALID_RESPONSE: {
        facility: 10,
        severity: "error",
        message: "OAuth userinfo endpoint returned an invalid or malformed response",
    },
    OAUTH_USERINFO_SUCCESS: {
        facility: 10,
        severity: "info",
        message: "Successfully retrieved user information from the OAuth provider",
    },
    REFRESH_USER_INFO_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred during user info refresh operation from provider",
    },
    OAUTH_CALLBACK_SUCCESS: {
        facility: 4,
        severity: "info",
        message: "OAuth callback completed and session was established",
    },
    OAUTH_CALLBACK_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred during OAuth callback operation",
    },
    // #region User
    USER_CREATED: {
        facility: 4,
        severity: "info",
        message: "Created user record",
    },
    USER_UPDATED: {
        facility: 4,
        severity: "info",
        message: "Updated user record",
    },
    USER_UPDATED_IN_DB: {
        facility: 4,
        severity: "info",
        message: "Updated user record with new fields",
    },
    // #region Verification Email
    SEND_VERIFICATION_EMAIL_INITIATED: {
        facility: 4,
        severity: "debug",
        message: "Starting verification email dispatch operation",
    },
    SEND_VERIFICATION_EMAIL_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred during verification email dispatch operation",
    },
    VERIFY_EMAIL_INITIATED: {
        facility: 4,
        severity: "debug",
        message: "Starting email verification operation",
    },
    VERIFY_EMAIL_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred during email verification operation",
    },
    // #region Password Management
    FORGOT_PASSWORD_INITIATED: {
        facility: 4,
        severity: "debug",
        message: "Starting forgot-password operation",
    },
    FORGOT_PASSWORD_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred during forgot-password operation",
    },
    RESET_PASSWORD_INITIATED: {
        facility: 4,
        severity: "debug",
        message: "Starting password reset operation",
    },
    RESET_PASSWORD_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred during password reset operation",
    },
    CHANGE_PASSWORD_INITIATED: {
        facility: 4,
        severity: "debug",
        message: "Starting password change operation",
    },
    CHANGE_PASSWORD_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred during password change operation",
    },
    // #region Email Change
    CHANGE_EMAIL_INITIATED: {
        facility: 4,
        severity: "debug",
        message: "Starting email change operation",
    },
    CHANGE_EMAIL_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred during email change operation",
    },
    VERIFY_EMAIL_CHANGE_INITIATED: {
        facility: 4,
        severity: "debug",
        message: "Starting email change verification operation",
    },
    VERIFY_EMAIL_CHANGE_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred during email change verification operation",
    },
    CANCEL_EMAIL_CHANGE_INITIATED: {
        facility: 4,
        severity: "debug",
        message: "Starting email change cancellation operation",
    },
    CANCEL_EMAIL_CHANGE_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred during email change cancellation operation",
    },
    // #region Magic Link
    SEND_MAGIC_LINK_INITIATED: {
        facility: 4,
        severity: "debug",
        message: "Starting magic link dispatch operation",
    },
    SEND_MAGIC_LINK_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred during magic link dispatch operation",
    },
    VERIFY_MAGIC_LINK_INITIATED: {
        facility: 4,
        severity: "debug",
        message: "Starting magic link verification operation",
    },
    VERIFY_MAGIC_LINK_SUCCESS: {
        facility: 4,
        severity: "info",
        message: "Magic link verification operation succeeded",
    },
    VERIFY_MAGIC_LINK_FAILED: {
        facility: 4,
        severity: "error",
        message: "Magic link verification operation failed",
    },
    VERIFY_MAGIC_LINK_ERROR: {
        facility: 4,
        severity: "error",
        message: "Error occurred during magic link verification operation",
    },
} as const
