import { Router, type IRouter } from "express";
import healthRouter from "./health";
import platformsRouter from "./platforms";
import productsRouter from "./products";
import analysesRouter from "./analyses";
import comparisonsRouter from "./comparisons";
import dashboardRouter from "./dashboard";
import authRouter from "./auth";
import trendsRouter from "./trends";
import bulkRouter from "./bulk";
import barcodeRouter from "./barcode";

const router: IRouter = Router();

router.use(authRouter);
router.use(healthRouter);
router.use(platformsRouter);
router.use(productsRouter);
router.use(barcodeRouter);
router.use(analysesRouter);
router.use(bulkRouter);
router.use(comparisonsRouter);
router.use(dashboardRouter);
router.use(trendsRouter);

export default router;
