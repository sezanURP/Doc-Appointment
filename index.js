
require("dotenv").config();
const cors = require('cors')

const express = require("express");

const app = express();
app.use(cors());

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

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();

    const db= client.db("doc-appointment");
    const doctorsCollection = db.collection("doctors");

    app.get("/doctors", async (req, res) => {
     const cursor = doctorsCollection.find();
     const result = await cursor.toArray();
     res.send(result);
    //  console.log(result);
    });

    app.get('/doctors/:doctorId', async (req, res) => {

    const docId = req.params.doctorId;
    const query = { _id: new ObjectId(docId) };
    
   
    const singleDoctor = await doctorsCollection.findOne(query); 
    
    res.send(singleDoctor);
  }) 

    // app.get("/doctors/:doctorId", async (req, res) => {
    //   const id = req.params.doctorId;
    //   const query = { _id: new ObjectId (id) };
    //   const doctor = await doctorsCollection.findOne(query);
    //   res.send(doctor);
    // });

   
    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);
