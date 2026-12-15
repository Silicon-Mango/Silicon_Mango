/* GET /api/v1/health: 200 when the API and its database answer, 503 otherwise. */
export default async function healthRoutes(app, { pool }) {
  app.get("/health", { config: { rateLimit: false } }, async (req, reply) => {
    try {
      await pool.query("SELECT 1");
      return { status: "ok" };
    } catch (err) {
      req.log.error({ err: { message: err.message } }, "health check: database unreachable");
      return reply.code(503).send({ status: "unavailable" });
    }
  });
}
