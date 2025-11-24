import { Router } from "express";
import { login, registerUser, logoutUser, verifyEmail, refreshAccessToken, forgotpasswordRequest,resetForgottenPassword,changeCurrentUserPassword,getCurrentUser,resendEmailVerification} from "../controllers/auth.controllers.js";
import { validate } from "../middlewares/validator.middleware.js";
import { userForgotPasswordValidator, userRegisterValidator, userResetForgotPasswordValidator, userChangeCurrentPasswordValidator } from "../validators/index.js";
import { userLoginValidator } from "../validators/index.js";
import {verifyJWT} from "../middlewares/auth.middleware.js"


const router=Router()
//unsecured routes
router.route("/register").post(userRegisterValidator(),validate,registerUser)
router.route("/login").post(userLoginValidator(),validate,login)
router.route("/verify-email/:verificationToken").get(verifyEmail)


router.route("/refresh-token").post(refreshAccessToken)
router.route("/forgot-password").post(userForgotPasswordValidator(),validate,forgotpasswordRequest)
router.route("/reset-password/:resetToken").post(userResetForgotPasswordValidator(),validate,resetForgottenPassword)
//protected route
router.route("/logout").post(verifyJWT,logoutUser)
router.route("/current-user").get(verifyJWT,getCurrentUser)
router.route("/change-password").post(verifyJWT,userChangeCurrentPasswordValidator(),validate,changeCurrentUserPassword)
router.route("/resend-verification-email").post(verifyJWT,resendEmailVerification)





export default router