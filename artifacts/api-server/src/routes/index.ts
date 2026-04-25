import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import patientsRouter from "./patients";
import testsRouter from "./tests";
import visitsRouter from "./visits";
import billsRouter from "./bills";
import reportsRouter from "./reports";
import dashboardRouter from "./dashboard";
import settingsRouter from "./settings";
import backupRouter from "./backup";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(patientsRouter);
router.use(testsRouter);
router.use(visitsRouter);
router.use(billsRouter);
router.use(reportsRouter);
router.use(dashboardRouter);
router.use(settingsRouter);
router.use(backupRouter);

export default router;
