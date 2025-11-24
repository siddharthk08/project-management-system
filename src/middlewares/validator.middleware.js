import { validationResult } from "express-validator";
import {ApiError} from "../utils/api-error.js"

export const validate=(req,res,next)=>{
    const errors=validationResult(req)
    if(errors.isEmpty()){
        return next()// passes on to next middleware
    }
    const extractedErrors=[]
    errors.array().map((err)=> extractedErrors.push({
        [err.path]:err.msg,
    }))
    throw new ApiError(422,"received data is not valid",extractedErrors)
}