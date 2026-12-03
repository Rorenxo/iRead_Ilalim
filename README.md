# Learning-Application


## Admin Account access

Admin
Email: admin.newilalim@ilalim.edu.ph
Password: Eduph.Ilalim.Admin+2026



## Frontend and backend access

This app is configured to allow both:

- Local frontend development from `http://localhost:*`
- Local frontend development from `http://127.0.0.1:*`
- Production frontend from `https://interactive-learning-app.netlify.app`
- Any extra frontend origins listed in the backend `ALLOWED_ORIGINS` environment variable

Example `ALLOWED_ORIGINS` value:

```env
ALLOWED_ORIGINS=https://interactive-learning-app.netlify.app,http://localhost:5173,http://127.0.0.1:5173
```

## Render deployment

Use these backend environment values in Render:

```env
JWT_SECRET=your_secret
MONGODB_URI=your_mongodb_connection_string
ALLOWED_ORIGINS=https://interactive-learning-app.netlify.app
```

Use `npm start` as the Render start command.

## Important MongoDB Atlas note

If Atlas blocks Render, the backend crashes before it can answer preflight requests. The browser then shows a CORS error even though the real issue is database connectivity.

To avoid that:

- Allow Render to access your Atlas cluster
- For quick testing, Atlas network access can temporarily include `0.0.0.0/0`
- Make sure the MongoDB user, password, and cluster URL in `MONGODB_URI` are correct

