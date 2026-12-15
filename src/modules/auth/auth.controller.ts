import type { RequestHandler } from "express";
import { sendResponse } from "../../utils/sendResponse";
import * as authService from "./auth.service";
import type { LoginBody, SignupBody } from "./auth.validation";

export const signup: RequestHandler = async (req, res) => {
  const body: SignupBody = req.body;
  const user = await authService.signup(body);

  sendResponse(res, 201, "User registered successfully", user);
};

export const login: RequestHandler = async (req, res) => {
  const body: LoginBody = req.body;
  const result = await authService.login(body);

  sendResponse(res, 200, "Login successful", result);
};