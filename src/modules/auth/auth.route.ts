import { Router } from "express";
import { validate } from "../../middleware/validate.middleware";
import { login, signup } from "./auth.controller";
import { loginBodySchema, signupBodySchema } from "./auth.validation";

const router = Router();

router.post("/signup", validate({ body: signupBodySchema }), signup);
router.post("/login", validate({ body: loginBodySchema }), login);

export default router;