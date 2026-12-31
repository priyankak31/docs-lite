import { app } from './app.js';
import { connectDb } from './db.js';

const port = process.env.PORT || 3001;

await connectDb();
app.listen(port, (err) => {
  if (err) throw err;
  console.log(`Server listening on http://localhost:${port}`);
});
