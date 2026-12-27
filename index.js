import express from "express";
import dotenv from "dotenv";
dotenv.config();
const app = express();
const port = process.env.PORT;
app.get("/",(req,res)=>{
    res.send("wellcome to bloodcare server");
})

app.listen(port,()=>{
    console.log(`server started successfully at Port: ${port}`);
})