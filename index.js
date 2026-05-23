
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


// Top 3 Doctors by Rating
app.get("/doctors/top", async (req, res) => {
  try {
    // sort({ rating: -1 }) মানে রেটিং বড় থেকে ছোট অনুযায়ী সাজাবে
    // limit(3) মানে শুধুমাত্র প্রথম ৩টি ডেটা আনবে
    const topDoctors = await doctorsCollection
      .find()
      .sort({ rating: -1 })
      .limit(3)
      .toArray();

    res.send(topDoctors);
  } catch (error) {
    console.error("Error fetching top doctors:", error);
    res.status(500).send({ message: "Internal server error" });
  }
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

  // app.get("/bookings", async (req, res) => {
  //   const cursor = appointmentsCollection.find();
  //   const result = await cursor.toArray();
  //   res.send(result);
  // });


 
// 1. Get My Bookings (Protected Route)
app.get("/bookings", verifyToken, async (req, res) => {
  try {
    const email = req.query.email;
    if (!email) {
      return res.status(400).send({ message: "Email is required" });
    }
    const query = { userEmail: email };
    const bookings = await appointmentsCollection.find(query).toArray();
    res.send(bookings);
  } catch (error) {
    res.status(500).send({ message: "Server error fetching bookings" });
  }
});

// 2. Update Booking (Protected Route)
app.patch("/bookings/:doctorId", verifyToken, async (req, res) => {
  try {
    const id = req.params.doctorId;
    const updateData = req.body;
    
    const filter = { _id: new ObjectId(id) };
    const updateDoc = {
      $set: {
        patientName: updateData.patientName,
        gender: updateData.gender,
        phone: updateData.phone,
        date: updateData.date,
        time: updateData.time,
        reason: updateData.reason,
      },
    };

    const result = await appointmentsCollection.updateOne(filter, updateDoc);
    res.send(result);
  } catch (error) {
    console.error("Error updating booking:", error);
    res.status(500).send({ message: "Internal server error" });
  }
});

// 3. Delete Booking (Protected Route)
app.delete("/bookings/:doctorId", verifyToken, async (req, res) => {
  try {
    const id = req.params.doctorId;
    const query = { _id: new ObjectId(id) };
    
    const result = await appointmentsCollection.deleteOne(query);
    res.send(result);
  } catch (error) {
    console.error("Error deleting booking:", error);
    res.status(500).send({ message: "Internal server error" });
  }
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
