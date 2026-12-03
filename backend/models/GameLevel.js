import mongoose from 'mongoose';

const gameLevelSchema = new mongoose.Schema(
    {
        gameId: { type: String, required: true, trim: true, lowercase: true },
        title: { type: String, required: true, trim: true },
        description: { type: String, default: '', trim: true },
        payload: { type: mongoose.Schema.Types.Mixed, default: {} },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

gameLevelSchema.index({ gameId: 1, createdAt: -1 });

const GameLevel = mongoose.model('GameLevel', gameLevelSchema);
export default GameLevel;
