export const environment = {
  production: false,
  apiBaseUrl: '/api', // proxied to sam-api via proxy.conf.json
  apiToken: 'change-me-user', // dev only; must match USER_TOKEN in the API's .env. Replaced by SSO later.
};
