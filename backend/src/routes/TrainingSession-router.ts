import { Router } from "express";
import { TrainingSessionController } from "../controllers/TrainingSession-controller.js";

const trainingSessionRouter = Router();
const trainingSessionController = new TrainingSessionController();

trainingSessionRouter.post("/", trainingSessionController.create);
trainingSessionRouter.get("/", trainingSessionController.index);
trainingSessionRouter.get("/history", trainingSessionController.history);
trainingSessionRouter.patch(
  "/:sessionId/sets/:setId",
  trainingSessionController.updateSet,
);
trainingSessionRouter.patch(
  "/:sessionId/finish",
  trainingSessionController.finish,
);

export { trainingSessionRouter };
