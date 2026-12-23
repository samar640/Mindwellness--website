import mongoose from "mongoose";
const ChallengeStateSchema = new mongoose.Schema({
    date: { type: String, required: true },
    moodLogs: { type: Number, default: 0 },
    breathingCycles: { type: Number, default: 0 },
    waterGlasses: { type: Number, default: 0 },
    allTodosDone: { type: Boolean, default: false },
    completed: { type: [String], default: [] },
}, { _id: false });
const PointsHistorySchema = new mongoose.Schema({
    date: { type: String, required: true },
    points: { type: Number, required: true },
}, { _id: false });
const GamificationSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true,
        index: true,
    },
    points: { type: Number, default: 0 },
    currentStreak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    lastActiveDate: { type: String, default: "" },
    badges: { type: [String], default: [] },
    counters: {
        breathingSessions: { type: Number, default: 0 },
        moodChecks: { type: Number, default: 0 },
        todosCompleted: { type: Number, default: 0 },
        waterLogDays: { type: Number, default: 0 },
    },
    dailyActions: {
        type: Map,
        of: [String],
        default: {},
    },
    pointsHistory: {
        type: [PointsHistorySchema],
        default: [],
    },
    challengeState: {
        type: ChallengeStateSchema,
        default: () => ({
            date: "",
            moodLogs: 0,
            breathingCycles: 0,
            waterGlasses: 0,
            allTodosDone: false,
            completed: [],
        }),
    },
}, { timestamps: true });
const Gamification = mongoose.model("Gamification", GamificationSchema);
export default Gamification;
