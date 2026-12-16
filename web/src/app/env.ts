/** API base URL. Local dev talks to the Nest server; production talks to the Render deployment. */
const PROD_API = 'https://tenantly-api.onrender.com/api';
export const API_URL = ['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://localhost:3000/api' : PROD_API;
export const HEALTH_URL = API_URL.replace(/\/api$/, '/health');
