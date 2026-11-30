export const environment = {
  production: false,
  useMockApi: true, // switch to false once sam-api serves /programs
  apiBaseUrl: '/api', // proxied to sam-api via proxy.conf.json
};
