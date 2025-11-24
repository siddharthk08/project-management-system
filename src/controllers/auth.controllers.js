import { ApiResponse } from "../utils/api-response.js";
import { asynchandler } from "../utils/async-handler.js";
import { User } from "../models/user.models.js";
import {ApiError} from "../utils/api-error.js"
import {emailVerificationMailgenContent,sendEmail} from "../utils/mail.js"
import Mailgen from "mailgen";
import jwt from "jsonwebtoken"
import crypto from "crypto";

import {forgotPasswordMailgenContent} from "../utils/mail.js"



const generateAcessTokenAndRefreshTokens=async(userId)=>{
    try{
        const user=await User.findById(userId)
        const accessToken=user.generateAccessToken()
        const refreshToken=user.generateRefreshToken()
        user.refreshToken=refreshToken
        await user.save({validateBeforeSave:false})
        return { accessToken, refreshToken };
    }
   catch(error){
    throw new ApiError(500,"something went wrong while generating accesstoken",[])

}
}




const registerUser=asynchandler(async(req,res)=>{
    const {email,username,password,role}=req.body
    const existedUser=await User.findOne({
        $or:[{username},{email}]
    })
    if(existedUser){
        throw new ApiError(409,"user with email or username already registered",[])
    }

    const user =await User.create({
        email,
        password,
        username,
        isEmailVerified:false
    })
    const{unHashedToken,HashedToken,tokenExpiry}=user.generateTemporaryToken()

    user.emailVerificationToken=HashedToken
    user.emailVerificationExpiry=tokenExpiry

    await user.save({validateBeforeSave:false})
    await sendEmail({
        email:user?.email,
        subject:"please verify your subject",
        mailgenContent:emailVerificationMailgenContent(
            user.username,
            `${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${unHashedToken}`,

        )
    })
 const createdUser=await User.findById(user._id).select(
    "-password -refreshToken -emailVeification -emailVerificationExpiry -emailVerificationToken" ,
)
if(!createdUser){
    throw new ApiError(500,"something went wrong while registering the user")
}
return res
.status(201)
.json(
    new ApiResponse(
        200,
        {user:createdUser},
        "User registered succes email has been sent out"
    )
)
})

const login=asynchandler(async (req,res)=>{
    const {email,password,username}=req.body

    if(!username || !email){
        throw new ApiError(400,"username or email is required")
    }
    const user=await User.findOne({email})

    if(!user){
        throw new ApiError(400,"user is not registered")
    }

   const isPasswordValid=await user.isPasswordCorrect(password)

   if(!isPasswordValid){
    throw new ApiError(400,"invalid Password")
   }
   const{accessToken,refreshToken}=await generateAcessTokenAndRefreshTokens(
    user._id,
)
    const loggedInUser=await User.findById(user._id).select(
    "-password -refreshToken -emailVeification -emailVerificationExpiry -emailVerificationToken" ,
    )
    const options={
        httpOnly:true,
        secure:true
    }

    return res
    .status(200)
    .cookie("accessToken",accessToken,options)
    .cookie("refreshToken",refreshToken,options)
    .json(
        new ApiResponse(
            200,
            {
                user:loggedInUser,
                accessToken,
                refreshToken
            },
            "user logged in succesfully"
        )
    )

})
const logoutUser=asynchandler(async(req,res)=>{
    await User.findByIdAndUpdate(
        req.user._id,
        {
        $set:{refreshToken:null},
        },
        {new:true}
    )
    
const options={
    httpOnly:true,
    secure:true,
}
return res
    .status(200)
    .clearCookie("accessToken",options)
    .clearCookie("refreshToken",options)
    .json(
        new ApiResponse(200,{},"user logged out successfully")
    )

    
})
const getCurrentUser=asynchandler(async(req,res)=>{
    return res
    .status(200)
    .json(new ApiResponse(200,req.user,"current user fetched successfully"))
})

const verifyEmail=asynchandler(async(req,res)=>{
    const {verificationToken}=req.params //token from the url should be same in routes
    if(!verificationToken){
        throw new ApiError(400,"verification token is missing")
    }
    let hashedToken=crypto
    .createHash("sha256")
    .update(verificationToken)
    .digest("hex")

    const user=await User.findOne({
        emailVerificationToken:hashedToken,
        emailVerificationExpiry:{$gt:Date.now()}, //this means token is still valid
    })
    if(!user){
        throw new ApiError(400,"invalid or expired email verification token")
    }

    user.emailVerificationToken=undefined //unnecessary data is not preserved
    user.emailVerificationExpiry=undefined
    user.isEmailVerified=true
    await user.save({validateBeforeSave:false})

    return res
    .status(200)
    .json(new ApiResponse(200,{
        isEmailVerified:true
    },"email verified successfully"))

})
const resendEmailVerification=asynchandler(async(req,res)=>{
    const user =await User.findById(req.user._id)
    if(!user){
        throw new ApiError(404,"user not found")
    }
    if(user.isEmailVerified){
        throw new ApiError(400,"email is already verified")
    }
    const{unHashedToken,HashedToken,tokenExpiry}=user.generateTemporaryToken()

    user.emailVerificationToken=HashedToken
    user.emailVerificationExpiry=tokenExpiry

    await user.save({validateBeforeSave:false})
    await sendEmail({
        email:user?.email,
        subject:"please verify your subject",
        mailgenContent:emailVerificationMailgenContent(
            user.username,
            `${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${unHashedToken}`,

        )
    })
    return res
    .status(200)
    .json(new ApiResponse(200,{},"email verification link has been resent"))

})

const refreshAccessToken=asynchandler(async(req,res)=>{
    const incomingRefreshToken=req.cookies.refreshToken || req.body.refreshToken
    if(!incomingRefreshToken){
        throw new ApiError(401,"refresh token is missing")
    }
    try{
        const decodedToken=jwt.verify(incomingRefreshToken,process.env.REFRESH_TOKEN_SECRET)
        const user=await User.findById(decodedToken?._id)
        if(!user){
            throw new ApiError(401,"Invalid refresh token - user not found")
        }
        if(!incomingRefreshToken===user.refreshToken){
            throw new ApiError(401,"refresh token expired, please login again")
        }
        const options={
            httpOnly:true,
            secure:true,                   
        }
        const {accessToken,refreshToken:newRefreshToken}=await generateAcessTokenAndRefreshTokens(user._id)
        user.refreshToken=newRefreshToken
        await user.save({validateBeforeSave:false})
        return res
        .status(200)
        .cookie("accessToken",accessToken,options)
        .cookie("refreshToken",newRefreshToken,options)
        .json(
            new ApiResponse(
                200,
                {accessToken,newRefreshToken},
                "access token refreshed successfully"
            )
        )
    }catch(error){
        throw new ApiError(401,"invalid refresh token")
    }
})

const forgotpasswordRequest=asynchandler(async(req,res)=>{
    const {email}=req.body
    const user=await User.findOne({
        email
    })
    if(!user){
        throw new ApiError(404,"user with given email not found")
    }
    const {unHashedToken,HashedToken,tokenExpiry}=user.generateTemporaryToken()
    user.forgotPasswordtoken=HashedToken
    user.forgotPasswordExpiry=tokenExpiry
    await user.save({validateBeforeSave:false})
    await sendEmail({
        email:user?.email,
        subject:"password reset request",
        mailgenContent:forgotPasswordMailgenContent(
            user.username,
            `${process.env.FORGOT_PASSWORD_URL}/${unHashedToken}`,
        )
    })
    return res
    .status(200)
    .json(new ApiResponse(200,{},"password reset link has been sent to your email"))
})

const resetForgottenPassword=asynchandler(async(req,res)=>{
    const {resetToken}=req.params
    const {newPassword}=req.body
    let hashedToken=crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex")
    const user=await User.findOne({
        forgotPasswordtoken:hashedToken,
        forgotPasswordExpiry:{$gt:Date.now()},
    })
    if(!user){
        throw new ApiError(400,"invalid or expired password reset token")
    }
    user.forgotPasswordExpiry=undefined
    user.forgotPasswordtoken=undefined
    user.password=newPassword
    await user.save()
    return res
    .status(200)
    .json(new ApiResponse(200,{},"password has been reset successfully"))


})

const changeCurrentUserPassword=asynchandler(async(req,res)=>{
    const {oldPassword,newPassword}=req.body
    const user=await User.findById(req.user._id)
    const isPasswordValid=await user.isPasswordCorrect(oldPassword)
    if(!isPasswordValid){
        throw new ApiError(400,"old password is incorrect")
    }
    user.password=newPassword
    await user.save()
    return res
    .status(200)
    .json(new ApiResponse(200,{},"password has been changed successfully"))

})
export {registerUser,login,logoutUser,getCurrentUser,verifyEmail,resendEmailVerification,refreshAccessToken,forgotpasswordRequest,resetForgottenPassword,changeCurrentUserPassword};
