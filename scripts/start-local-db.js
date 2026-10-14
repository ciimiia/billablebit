const EmbeddedPostgres = require("embedded-postgres").default;

const pg = new EmbeddedPostgres({
  databaseDir: ".pgdata",
  user: "postgres",
  password: "postgres",
  port: 54329,
  persistent: true,
});

(async () => {
  try {
    await pg.initialise();
  } catch {
    // already initialised
  }
  await pg.start();
  try {
    await pg.createDatabase("timesheet");
  } catch {
    // already exists
  }
  console.log("ready");
})();
