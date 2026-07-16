import { Router, type IRouter } from "express";
import healthRouter from "./health";
import platformsRouter from "./platforms";
import productsRouter from "./products";
import analysesRouter from "./analyses";
import comparisonsRouter from "./comparisons";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(platformsRouter);
router.use(productsRouter);
router.use(analysesRouter);
router.use(comparisonsRouter);
router.use(dashboardRouter);

export default router;
