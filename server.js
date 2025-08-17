const express = require("express");
const mongoose = require("mongoose");

const app = express();
app.use(express.json());

// ✅ Connect to MongoDB Atlas
mongoose.connect(
  "mongodb+srv://sarkarprakriti5:Tintin22%2A%2A@cluster0.1qsqqne.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0"
)
.then(() => {
  console.log("✅ Connected to MongoDB Atlas");
})
.catch((error) => {
  console.error("❌ MongoDB connection error:", error);
});

// ================= TEST ROUTE =================
app.get("/", (req, res) => {
  res.send("Hello Prakriti, your server is working and MongoDB is connected! 🚀");
});

// ================= USER MODEL =================
const userSchema = new mongoose.Schema({
  name: String,
  email: String
});
const User = mongoose.model("User", userSchema);

// ✅ Add a new user
app.post("/add-user", async (req, res) => {
  try {
    const newUser = new User({
      name: req.body.name,
      email: req.body.email
    });
    await newUser.save();
    res.status(201).json({ message: "✅ User added successfully!", user: newUser });
  } catch (err) {
    res.status(500).json({ error: "❌ Error adding user: " + err.message });
  }
});

// ================= GROUP MODEL =================
const groupSchema = new mongoose.Schema({
  name: String,
  members: [
    {
      name: String,
      isActive: { type: Boolean, default: true }
    }
  ]
});
const Group = mongoose.model("Group", groupSchema);

// ✅ Create a new group
app.post("/create-group", async (req, res) => {
  try {
    const { name, members } = req.body;
    if (!name) return res.status(400).json({ error: "Group name is required" });

    const group = new Group({
      name,
      members: members?.map(m => ({ name: m })) || []
    });

    await group.save();
    res.status(201).json({ message: "✅ Group created successfully!", group });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ✅ Get all groups
app.get("/get-groups", async (req, res) => {
  try {
    const groups = await Group.find();
    res.json(groups);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ✅ Join group
app.post("/join-group", async (req, res) => {
  try {
    const { groupId, memberName } = req.body;
    if (!groupId || !memberName) {
      return res.status(400).json({ error: "groupId and memberName are required" });
    }

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });

    const existingMember = group.members.find(m => m.name === memberName);

    if (existingMember) {
      existingMember.isActive = true; // Reactivate
    } else {
      group.members.push({ name: memberName, isActive: true });
    }

    await group.save();
    res.json({ message: "✅ Member joined successfully!", group });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ✅ Leave group
app.post("/leave-group", async (req, res) => {
  try {
    const { groupId, memberName } = req.body;
    if (!groupId || !memberName) {
      return res.status(400).json({ error: "groupId and memberName are required" });
    }

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });

    const member = group.members.find(m => m.name === memberName);
    if (!member) return res.status(404).json({ error: "Member not found in this group" });

    member.isActive = false;
    await group.save();

    res.json({ message: "✅ Member left the group successfully!", group });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ================= EXPENSE MODEL =================
const expenseSchema = new mongoose.Schema({
  groupId: { type: mongoose.Schema.Types.ObjectId, ref: "Group", required: true },
  amount: { type: Number, required: true },
  paidBy: { type: String, required: true },
  description: String,
  date: { type: Date, default: Date.now }
});
const Expense = mongoose.model("Expense", expenseSchema);

// ✅ Add a new expense (only active members will share it)
app.post("/add-expense", async (req, res) => {
  try {
    const { groupId, amount, paidBy, description } = req.body;

    if (!groupId || !amount || !paidBy) {
      return res.status(400).json({ error: "❌ groupId, amount, and paidBy are required" });
    }

    // Find group
    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ error: "❌ Group not found" });

    // Filter only active members
    const activeMembers = group.members.filter(m => m.isActive);
    if (activeMembers.length === 0) {
      return res.status(400).json({ error: "❌ No active members in this group" });
    }

    // Split equally among active members
    const splitAmount = amount / activeMembers.length;

    // Save expense
    const expense = new Expense({ groupId, amount, paidBy, description });
    await expense.save();

    res.status(201).json({
      message: "✅ Expense added successfully!",
      expense,
      splitAmong: activeMembers.map(m => m.name),
      splitAmount
    });
  } catch (error) {
    res.status(500).json({ error: "❌ Error adding expense: " + error.message });
  }
});

// ✅ Get all expenses of a group
app.get("/get-expenses/:groupId", async (req, res) => {
  try {
    const expenses = await Expense.find({ groupId: req.params.groupId });
    res.json(expenses);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ================= START SERVER =================
app.listen(3000, () => {
  console.log("🚀 Server running on http://localhost:3000");
});