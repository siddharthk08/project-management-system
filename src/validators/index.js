import { body } from "express-validator";

const userRegisterValidator=()=>{
    return [
        body("email")
        .trim()
        .notEmpty()
        .withMessage("Email is required")
        .isEmail()
        .withMessage("Email is invalid"),

        body("username")
        .trim()
        .notEmpty()
        .withMessage("Username is Required")
        .isLowercase()
        .withMessage("username must be lowercase")
        .isLength({min:3})
        .withMessage("Username must be atleast 3 character long"),

        body("password")
        .trim()
        .notEmpty()
        .withMessage("Password is required"),

        body("fullname").optional().trim()
    ]
}

const userLoginValidator=()=>{
    return[
        body("email")
        .optional()
        .isEmail()
        .withMessage("email is in valid"),
        body("password").notEmpty().withMessage("Passwor is required"),
    ]
}
const userChangeCurrentPasswordValidator=()=>{
    return[
        body("oldPassword")
        .notEmpty()
        .withMessage("Old password is required"),
        body("newPassword")
        .notEmpty()
        .withMessage("New password is required")

    ]
}

const userForgotPasswordValidator=()=>{
    return[
        body("email")
        .trim()
        .notEmpty()
        .withMessage("Email is required")
        .isEmail()
        .withMessage("Email is invalid"),
    ]
}
const userResetForgotPasswordValidator=()=>{
    return[
        body("newPassword")
        .trim()
        .notEmpty()
        .withMessage("New password is required"),
        body("confirmPassword")
    .notEmpty()
    .withMessage("Confirm password is required")
     .custom((value, { req }) => {
        if (value !== req.body.newPassword) {
          throw new Error("Passwords do not match");
        }
        return true;
      }),
    ]
}
export{
    userRegisterValidator,
    userLoginValidator,
    userChangeCurrentPasswordValidator,
    userForgotPasswordValidator,
    userResetForgotPasswordValidator
}