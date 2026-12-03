import mongoose from 'mongoose';

const classroomSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        description: { type: String, default: '', trim: true },
        teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', required: true },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

classroomSchema.index({ teacherId: 1, name: 1 }, { unique: true });

const Classroom = mongoose.model('Classroom', classroomSchema);
export default Classroom;