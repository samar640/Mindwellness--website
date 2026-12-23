import mongoose from "mongoose";
const AlertSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },
    entryKey: {
        type: String,
        required: true,
    },
    source: {
        type: String,
        // FIXED: Added missing types to match your Zod validation in the routes file
        enum: [
            "today",
            "journey",
            "mood",
            "healing",
            "music",
            "inspirations",
            "chatbot",
            "images",
            "gamification"
        ],
        required: true,
        index: true,
    },
    title: {
        type: String,
        required: true,
        trim: true,
    },
    detail: {
        type: String,
        required: true,
        trim: true,
    },
    route: {
        type: String,
        required: true,
        trim: true,
    },
    entryDate: {
        type: String,
        required: true,
        trim: true,
    },
    choice: {
        type: String,
        default: "",
        trim: true,
    },
    goal: {
        type: String,
        default: "",
        trim: true,
    },
    reflection: {
        type: String,
        default: "",
        trim: true,
    },
    payload: {
        type: mongoose.Schema.Types.Mixed,
        default: {},
    },
}, {
    // Automatically adds createdAt and updatedAt fields
    timestamps: true,
});
// Ensures a user cannot have two alerts with the same entryKey (prevents duplicates)
AlertSchema.index({ userId: 1, entryKey: 1 }, { unique: true });
const Alert = mongoose.model("Alert", AlertSchema);
export default Alert;
