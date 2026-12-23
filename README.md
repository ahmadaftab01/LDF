# LDF (fictional, for fun)

- `public/`: the website
- `server.js`, `content.json`: the API and its default content, served by `netlify/functions/api.js`
- `netlify/database/migrations/`: database tables, applied by Netlify on each deploy

Deploy: import this GitHub repository in Netlify and add JWT_SECRET, ADMIN_EMAIL and ADMIN_PASSWORD as environment variables. The database is provided by Netlify. Keep the folders when uploading files to GitHub.

Admin login: until ADMIN_EMAIL and ADMIN_PASSWORD are set, a placeholder admin account is created automatically — email `admin@ldf.local`, password `changeme123`. It only works for changing site content; set ADMIN_EMAIL and ADMIN_PASSWORD to get your own admin account, and the placeholder is removed automatically on the next start.
