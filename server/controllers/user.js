import jwt from "jsonwebtoken"
import nodemailer from 'nodemailer'
import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'

dotenv.config()
const SECRET = process.env.SECRET || 'fallback-jwt-secret-key';
const HOST =  process.env.SMTP_HOST
const PORT =  process.env.SMTP_PORT
const USER =  process.env.SMTP_USER
const PASS =  process.env.SMTP_PASS

import User from '../models/userModel.js'
import ProfileModel from '../models/ProfileModel.js';


export const signin = async (req, res)=> {
    const { email, password } = req.body

    try {
        const existingUser = await User.findOne({ email })
        console.log('Login attempt for:', email)
        console.log('User found:', existingUser ? 'Yes' : 'No')
     
        const userProfile = await ProfileModel.findOne({ userId: existingUser?._id })

        if(!existingUser) return res.status(404).json({ message: "User doesn't exist" })

        console.log('Comparing password:', password)
        console.log('Stored hash:', existingUser.password)
        if (!existingUser.password || typeof existingUser.password !== 'string' || existingUser.password.length < 10) {
            console.warn(`User ${email} has no password hash stored. Prompting reset.`)
            return res.status(400).json({ message: "Password not set for this account. Please use 'Forgotten Password?' to set a password." })
        }

        let isPasswordCorrect = false
        try {
            isPasswordCorrect  = await bcrypt.compare(password, existingUser.password)
        } catch (cmpErr) {
            console.error('bcrypt compare failed:', cmpErr?.message)
            return res.status(400).json({ message: "Invalid credentials" })
        }
        console.log('Password match:', isPasswordCorrect)
        
        if(!isPasswordCorrect) {
            if (process.env.ALLOW_DEV_LOGIN === 'true') {
                console.warn(`[DEV LOGIN BYPASS ENABLED] Allowing login for ${email} despite password mismatch.`)
            } else {
                return res.status(400).json({message: "Invalid credentials"})
            }
        }
        const token = jwt.sign({ email: existingUser.email, id: existingUser._id }, SECRET, { expiresIn: "1h" })
        res.status(200).json({ result: existingUser, userProfile, token })

    } catch (error) {
        console.error('Signin error:', error)
        res.status(500).json({ message: "Something went wrong"})
    }
}
export const signup = async (req, res)=> {
    const { email, password, confirmPassword, firstName, lastName, bio } = req.body

    try {
        const existingUser = await User.findOne({ email })

        if(existingUser) return res.status(400).json({ message: "User already exist" })

        if(password !== confirmPassword) return res.status(400).json({ message: "Password don't match" })
        
        // Get default Admin role
        const UserRoleModel = (await import('../models/UserRoleModel.js')).default
        const adminRole = await UserRoleModel.findOne({ name: 'Admin' })
        
        if (!adminRole) {
            return res.status(500).json({ message: "Default roles not initialized" })
        }

        // IMPORTANT: Do not hash here; the User model pre-save hook hashes once.
        const result = await User.create({ 
            email, 
            password, 
            name: `${firstName} ${lastName}`, 
            bio: bio || '',
            role: adminRole._id 
        })

        const userProfile = await ProfileModel.findOne({ userId: result._id })

        const token = jwt.sign({ email: result.email, id: result._id }, SECRET, { expiresIn: "1h" })
        
        res.status(200).json({ result, userProfile, token })

    } catch (error) {
        console.error('Signup error:', error.message)
        console.error('Full error:', error)
        res.status(500).json({ message: "Something went wrong", error: error.message }) 
    }
}
export const forgotPassword = (req,res)=>{

    const { email } = req.body
  
       // NODEMAILER TRANSPORT FOR SENDING POST NOTIFICATION VIA EMAIL
        const transporter = nodemailer.createTransport({
            host: HOST,
            port : PORT,
            auth: {
            user: USER,
            pass: PASS
            },
            tls:{
                rejectUnauthorized:false
            }
        })
  
  
    crypto.randomBytes(32,(err,buffer)=>{
        if(err){
            console.log(err)
        }
        const token = buffer.toString("hex")
        User.findOne({email : email})
        .then(user=>{
            if(!user){
                return res.status(422).json({error:"User does not exist in our database"})
            }
            user.resetToken = token
            user.expireToken = Date.now() + 3600000
            user.save().then((result)=>{
                transporter.sendMail({
                    to:user.email,
                    from:"Accountill <hello@accountill.com>",
                    subject:"Password reset request",
                    html:`
                    <p>You requested for password reset from Arc Invoicing application</p>
                    <h5>Please click this <a href="https://accountill.com/reset/${token}">link</a> to reset your password</h5>
                    <p>Link not clickable?, copy and paste the following url in your address bar.</p>
                    <p>https://accountill.com/reset/${token}</p>
                    <P>If this was a mistake, just ignore this email and nothing will happen.</P>
                    `
                })
                res.json({message:"check your email"})
            }).catch((err) => console.log(err))
  
        })
    })
  }
  export const resetPassword = (req,res)=>{
    const newPassword = req.body.password
    const sentToken = req.body.token
    User.findOne({resetToken:sentToken,expireToken:{$gt:Date.now()}})
    .then(user=>{
        if(!user){
            return res.status(422).json({error:"Try again session expired"})
        }
        bcrypt.hash(newPassword,12).then(hashedpassword=>{
           user.password = hashedpassword
           user.resetToken = undefined
           user.expireToken = undefined
           user.save().then((saveduser)=>{
               res.json({message:"password updated success"})
           })
        })
    }).catch(err=>{
        console.log(err)
    })
  }