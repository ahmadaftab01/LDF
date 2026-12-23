const serverless=require('serverless-http'),handler=serverless(require('../../server'));
// Netlify can pass either the public /api path or the function's own path; Express routes only use /api.
exports.handler=(event,context)=>handler({...event,path:event.path.replace(/^\/\.netlify\/functions\/api/,'/api')},context);
