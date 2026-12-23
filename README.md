# LDF Headquarters (fictional, for fun)
Vue 3 + Express + PostgreSQL.

## Publish it free
1. Create a free database at neon.tech and copy its connection string.
2. Upload this folder to a new GitHub repository.
3. On render.com choose New > Blueprint and pick the repository.
4. Enter DATABASE_URL, ADMIN_EMAIL and ADMIN_PASSWORD. JWT_SECRET is generated.
5. Deploy, then share the https://….onrender.com link on WhatsApp.

Tables are created on first start. Log in with the admin email to open the Admin page.
Free Render services sleep when idle, so the first visit can take about a minute.
For a custom domain, set PUBLIC_URL to it (used for link previews).

## Run on your computer (Node 20.6+)
Copy .env.example to .env, fill it in, then:
npm install && node --env-file=.env server.js
