/*import dotenv from "dotenv";
dotenv.config({
    path:"./.env",

})// to define the path of env file

let myusername=process.env.name;
let mydatabase=process.env.database;
console.log("value",mydatabase);
console.log("value",myusername);


console.log("start of backendproject");
*/
//import express from "express"
import dotenv from "dotenv"
import app from "./app.js"
import connectDB from "./db/index.js"
//const app=express()

const port = process.env.port || 3000


dotenv.config({
    path:"./.env",

})
/*
app.get('/instagram', (req, res) => {
  res.send('this is an instagram')
})
*/
connectDB()
  .then(()=>{
    app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})
  })
  .catch((err)=>{
      console.log("mongo connection error",err)
      process.exit(1)
  })
