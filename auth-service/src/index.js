const app = require("./app");
require("dotenv").config();

const PORT = process.env.PORT || 3006;

app.listen(PORT, () => {
  console.log(`Auth Service running on port ${PORT}`);
});
