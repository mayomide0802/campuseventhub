const express = require('express');
const mongoose = require('mongoose');
const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(__dirname));

// Connect to local MongoDB instance
mongoose.connect('mongodb://127.0.0.1:27017/campusEventHub')
    .then(() => console.log("🍃 MongoDB Secure Instance Running..."))
    .catch(err => console.error("Database connection error:", err));

// USER SCHEMA (Proposal Goal: Manage User Accounts)
const userSchema = new mongoose.Schema({
    name: String,
    role: { type: String, enum: ['student', 'organizer'], default: 'student' }
});
const User = mongoose.model('User', userSchema);

// EVENT SCHEMA (Proposal Goals: Track Attendance & Capacity)
const eventSchema = new mongoose.Schema({
    title: String,
    date: String,
    venue: String,
    capacity: Number,
    attendees: [String] // Array storing strings of student names who registered!
});
const Event = mongoose.model('Event', eventSchema);

// 1. LOGIN / SIGNUP ENDPOINT
app.post('/api/login', async (req, res) => {
    const { name, role } = req.body;
    try {
        // Find existing user, or create them if they are logging in for the first time
        let user = await User.findOne({ name, role });
        if (!user) {
            user = new User({ name, role });
            await user.save();
            console.log(`👤 New Account Created in MongoDB: ${name} (${role})`);
        }
        res.json(user);
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// 2. GET ALL EVENTS
app.get('/api/events', async (req, res) => {
    try {
        const events = await Event.find();
        res.json(events);
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// 3. CREATE EVENT
app.post('/api/events', async (req, res) => {
    try {
        // Give new events an empty list of attendees to start with
        const eventData = { ...req.body, attendees: [] };
        const newEvent = new Event(eventData);
        await newEvent.save();
        console.log("📥 Event Saved to MongoDB:", newEvent.title);
        res.sendStatus(200);
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// 4. TRANSACTIONAL EVENT REGISTRATION (Proposal Goal: Track Attendance)
app.post('/api/register', async (req, res) => {
    const { eventId, studentName } = req.body;
    try {
        const event = await Event.findById(eventId);
        if (!event) return res.status(404).send("Event not found");

        if (event.capacity > 0 && !event.attendees.includes(studentName)) {
            event.capacity -= 1;                  // Reduce seating vacancy
            event.attendees.push(studentName);     // Log student directly to roster array
            await event.save();                   // Save state update to MongoDB
            
            console.log(`🎟️ [Database Update] ${studentName} added to roster for: ${event.title}`);
            res.sendStatus(200);
        } else {
            res.status(400).send("Registration error: Event full or already registered");
        }
    } catch (err) {
        res.status(500).send(err.message);
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Complete Architecture Online at: http://localhost:3000`);
});