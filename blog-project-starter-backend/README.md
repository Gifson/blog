# Blog backend configuration

## Admin-only blog deletion

The delete endpoint verifies the caller's Firebase ID token and only permits the admin UID configured in the app. For this verification, configure `FIREBASE_SERVICE_ACCOUNT` with the full service-account JSON for the same Firebase project used by the frontend.

Set this variable in the backend's local `.env` file and in the backend deployment environment. Keep the service-account key private and never commit it. Until it is configured, delete requests return `503 Service Unavailable`.
