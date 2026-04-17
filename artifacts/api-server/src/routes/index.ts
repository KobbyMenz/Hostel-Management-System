import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import studentsRouter from "./students";
import roomsRouter from "./rooms";
import allocationsRouter from "./allocations";
import paymentsRouter from "./payments";
import dashboardRouter from "./dashboard";
import studentRouter from "./student";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(studentsRouter);
router.use(roomsRouter);
router.use(allocationsRouter);
router.use(paymentsRouter);
router.use(dashboardRouter);
router.use(studentRouter);

export default router;
