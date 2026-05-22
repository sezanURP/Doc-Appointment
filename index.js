
require("dotenv").config();
const cors = require('cors')

const express = require("express");
const { createRemoteJWKSet, jwtVerify } = require("jose-cjs");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 8080;

app.get("/", (req, res) => {
  res.send("Server is running successfully!");
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});



const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');



const uri = process.env.DB_URI ;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});


const JWKS = createRemoteJWKSet(new URL(`${process.env.CLIENT_URI}/api/auth/jwks`));

const verifyToken = async (req, res, next) => {
  const authHeader = req?.headers.authorization;

  console.log("Authorization Header:", authHeader); // Debugging line


  if (!authHeader) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const token = authHeader.split(" ")[1];
  if (!token) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const { payload } = await jwtVerify(token, JWKS);
    console.log(payload);
    next();
  } catch (error) {
    return res.status(403).json({ message: "Forbidden" });
  }
};

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();

    const db= client.db("doc-appointment");
    const doctorsCollection = db.collection("doctors");
    const appointmentsCollection = db.collection("bookings");

    app.get("/doctors", async (req, res) => {
     const cursor = doctorsCollection.find();
     const result = await cursor.toArray();
     res.send(result);
    //  console.log(result);
    });

    app.get('/doctors/:doctorId', verifyToken,
      
      async (req, res) => {


    const docId = req.params.doctorId;
    const query = { _id: new ObjectId(docId) };
    
   
    const singleDoctor = await doctorsCollection.findOne(query); 
    
    res.send(singleDoctor);
  }) 

 // ব্যাকএন্ডের POST রাউট আপডেট করুন
app.post("/bookings", verifyToken, async (req, res) => {
  try {
    const booking = req.body;

    // ১. চেক করা হচ্ছে ডাটাবেসে এই ইউজার এবং এই ডক্টরের কোনো বুকিং আগে থেকেই আছে কি না
    const query = {
      userEmail: booking.userEmail,
      doctorId: booking.doctorId
    };

    const alreadyBooked = await appointmentsCollection.findOne(query);

   
    if (alreadyBooked) {
      return res.status(400).send({ 
        success: false, 
        message: "You already have an appointment with this doctor." 
      });
    }

  
    const result = await appointmentsCollection.insertOne(booking);
    res.status(201).send(result);

  } catch (error) {
    // console.error("Booking Error:", error);
    res.status(500).send({ success: false, message: "Internal Server Error" });
  }
});

  app.get("/bookings", async (req, res) => {
    const cursor = appointmentsCollection.find();
    const result = await cursor.toArray();
    res.send(result);
  });

    
   
    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);
