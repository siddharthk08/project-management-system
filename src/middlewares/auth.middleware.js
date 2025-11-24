import { User } from "../models/user.models.js";
import { ApiError } from "../utils/api-error.js";
import {asynchandler} from "../utils/async-handler.js"
import jwt from "jsonwebtoken"

export const verifyJWT=asynchandler(async(req,res,next)=>{
    const token=req.cookies?.accessToken || req.header("Authorization")?.replace("Bearer ","") 
    if(!token){
        throw new ApiError(401,"Unauthorized, token is missing")

    }
    try{
        const decodedToken=jwt.verify(token,process.env.ACCESS_TOKEN_SECRET)
        const user=await User.findById(decodedToken?._id).select("-password -refreshToken -emailVerificationExpiry -emailVerificationToken")
        if(!user){
            throw new ApiError(401,"Unauthorized, user not found")
        }
        req.user=user
        next()
    }catch(error){
        throw new ApiError(401,"invalid access token")
    }

})