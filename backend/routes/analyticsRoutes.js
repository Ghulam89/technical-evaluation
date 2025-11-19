import express from "express";
import { AnalyticsController } from "../controller/analyticsController.js";
import { auth, allowRoles } from "../middleware/auth.js";

const createAnalyticsRoutes = () => {
  const router = express.Router();

  /**
   * @swagger
   * tags:
   *   - name: Analytics
   *     description: Task KPI and reporting endpoints
   */

  router.use(auth);

  /**
   * @swagger
   * /api/analytics:
   *   get:
   *     summary: Get workspace analytics
   *     description: Accessible to Admin and Manager roles.
   *     tags: [Analytics]
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Analytics summary
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               additionalProperties: true
   */
  router.get("/", allowRoles("Admin", "Manager"), AnalyticsController.getAnalytics);

  return router;
};

export default createAnalyticsRoutes;

