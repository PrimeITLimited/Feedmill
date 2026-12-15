# Local ERP setup

Use the included `.env.local` for your existing local configuration. Keep it private and out of Git. For transactional ERP operations MongoDB must be a replica set (or Atlas). Example local connection settings (not credentials):

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/?replicaSet=rs0
MONGODB_DB=FeedMill
```

Use Node.js 22.13 or newer. Run `npm ci`, then `npm run dev`. Do not run reset/seed commands against an existing database. Use `npm test` and `npm run build` before deployment.
