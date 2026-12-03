# Backend configuration

## MongoDB Atlas

1. Create a database user in Atlas and allow the backend's network under **Network Access**.
2. Copy the cluster connection string and replace its username, password, cluster host, and database name.
3. Create a `.env` file in this directory and set `MONGODB_URI` to that connection string. URL-encode special characters in the database password.
4. Start the backend with `npm start` or `node index.js`.

The `.env` file is ignored by Git. For deployment, configure `MONGODB_URI` as a backend environment variable instead of committing credentials.
