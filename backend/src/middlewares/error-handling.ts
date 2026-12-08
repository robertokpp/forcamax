import { ErrorRequestHandler } from "express";
import { ZodError, z } from "zod";
import { AppError } from "../utils/AppError.js";

export const errorHandling: ErrorRequestHandler = (
  error,
  request,
  response,
  next,
) => {
  if (error instanceof AppError) {
    response.status(error.statusCode).json({ message: error.message });
    return;
  }

  if (error instanceof ZodError) {
    response
      .status(400)
      .json({ message: "Validation error", issues: z.treeifyError(error) });
    return;
  }

  console.error(error);
  response.status(500).json({ message: "Erro interno do servidor." });
  return;
};
