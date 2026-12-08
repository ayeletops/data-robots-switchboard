import board from '../server/index.js';
const pagesOrigin = 'https://ayeletops.github.io';
export default {
  async fetch(request) {
    const isApi = new URL(request.url).pathname.startsWith('/api/');
    const allowed = request.headers.get('Origin') === pagesOrigin;
    if (isApi && request.method === 'OPTIONS') {
      if (!allowed) return new Response('Origin not enabled', {status:403});
      return new Response(null,{status:204,headers:{
        'Access-Control-Allow-Origin':pagesOrigin,
        'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers':'Content-Type, Accept',
        'Access-Control-Max-Age':'600', 'Vary':'Origin',
      }});
    }
    const response = await board.fetch(request, process.env);
    if (!isApi || !allowed) return response;
    const headers = new Headers(response.headers);
    headers.set('Access-Control-Allow-Origin',pagesOrigin);
    headers.append('Vary','Origin');
    return new Response(response.body,{status:response.status,headers});
  },
};
