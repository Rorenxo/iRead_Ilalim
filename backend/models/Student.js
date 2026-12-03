import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const studentSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        username: { type: String, required: true, unique: true, lowercase: true, trim: true },
        password: { type: String, required: true },
        classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom', default: null },
        teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', default: null },
        progress: { type: mongoose.Schema.Types.Mixed, default: {} },
    },
    { timestamps: true }
);

studentSchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    this.password = await bcrypt.hash(this.password, 10);
});

studentSchema.methods.comparePassword = function (plain) {
    return bcrypt.compare(plain, this.password);
};

const Student = mongoose.model('Student', studentSchema);
export default Student;
